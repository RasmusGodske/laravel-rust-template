use laravel::http::Response;
use laravel::prelude::*;

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::FactorStepUpQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcSessionCheckConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackOutcome, OidcProfile,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::callback;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationCodeFlowService, OidcAuthorizationService, OidcProviderQueryService,
    OidcRefreshTokenKeepingService, OidcSignInCreationService, OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, StepUpAction};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

const LINK_NOT_YOU: &str = "identity-authentication-sign-in-method-oidc-link-not-you";
const LINK_VERIFY_FIRST: &str = "identity-authentication-sign-in-method-oidc-link-verify-first";
const LINK_TAKEN: &str = "identity-authentication-sign-in-method-oidc-link-taken";

/// A signed-in person connecting a provider's account to their own, for the actor: only a person, only a provider in use, only when they proved it is them
/// recently (as when they change how they sign in). The way back from the provider does the linking, by the provider's id for the person.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcLinkCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcLinkCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Sends the person to the provider, remembering in their session that they are connecting it. They are sent back to their settings, told why, when they may not.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn start(
        &self,
        session: &Session,
        key: &str,
    ) -> laravel::Result<Response> {
        laravel::abort_unless(OidcSignInQueryService::can_sign_in().await?.is_allowed(), 404)?;
        let user_id = self.actor.user_id().ok_or_else(|| laravel::abort(403))?;
        laravel::abort_unless(
            OidcAuthorizationService::may_connect_this_oidc_account(self.actor, &user_id).is_allowed(),
            403,
        )?;
        let provider = OidcProviderQueryService::find_active(key)
            .await?
            .ok_or_else(|| laravel::abort(404))?;
        let Some(current) = CurrentSessionQueryService::of(session).await? else {
            return Err(laravel::abort(403));
        };
        if let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
            .check(&current, StepUpAction::ChangeFactors)
            .await?
            .refusal
        {
            return Ok(Redirect::route(security_factors, ())
                .with("problem", refusal.message)
                .into_response());
        }
        let callback_path = RoutePathQueryService::of(callback, provider.key.clone())?;
        match OidcAuthorizationCodeFlowService::authorize_address_for(
            session,
            &provider,
            &callback_path,
            Some(&user_id.to_string()),
        )
        .await
        {
            Ok(address) => Ok(Response::new(laravel::inertia::location(&address)?)),
            Err(why) => {
                crate::log_event!(warn, "oidc.link_not_started", provider = %provider.key, why = ?why);
                Ok(Redirect::route(security_factors, ())
                    .with(
                        "problem",
                        TranslationQueryService::text_now(
                            "identity-authentication-sign-in-method-oidc-provider-cannot-be-reached",
                            &[("provider", provider.label.clone().into())],
                        ),
                    )
                    .into_response())
            }
        }
    }

    /// The way back from the provider for a person who connects it to the account they are signed in to. The provider's id for the person is linked, and only to
    /// the user who started this in this browser and proved recently that it is them; an id that belongs to another user is not moved.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn finish(
        &self,
        session: &Session,
        provider_key: &str,
        provider_label: &str,
        profile: &OidcProfile,
        connecting_user_id: &str,
    ) -> laravel::Result<OidcCallbackOutcome> {
        let refused = |why: &'static str| OidcCallbackOutcome::LinkRefused {
            why,
            provider: provider_label.to_owned(),
        };
        // The actor is whoever is signed in in this browser: it must be the one who started this.
        let Ok(user_id) = connecting_user_id.parse::<Uuid>() else {
            return Ok(refused(LINK_NOT_YOU));
        };
        if OidcAuthorizationService::may_connect_this_oidc_account(self.actor, &user_id)
            .refusal
            .is_some()
        {
            return Ok(refused(LINK_NOT_YOU));
        }
        let Some(current) = CurrentSessionQueryService::of(session).await? else {
            return Ok(refused(LINK_NOT_YOU));
        };
        if FactorStepUpQueryOnBehalfService::new(self.actor)
            .check(&current, StepUpAction::ChangeFactors)
            .await?
            .refusal
            .is_some()
        {
            return Ok(refused(LINK_VERIFY_FIRST));
        }
        // Who may connect (the account's own person) and the rule about the provider's account (it is never moved from another user): the first to refuse answers.
        if ActionCheck::first_refusal([
            OidcAuthorizationService::may_connect_this_oidc_account(self.actor, &user_id),
            OidcSignInCreationService::can_connect(user_id, provider_key, &profile.subject).await?,
        ])
        .refusal
        .is_some()
        {
            crate::log_event!(warn, "oidc.link_refused", provider = %provider_key, "the provider's account is connected to another user");
            return Ok(refused(LINK_TAKEN));
        }
        OidcSignInCreationService::link(self.actor, user_id, provider_key, &profile.subject).await?;
        // Only where the check that uses it is on: a long-lived secret nobody uses is not kept.
        let check_is_on = laravel::config().section::<OidcSessionCheckConfig>().minutes > 0;
        if let (true, Some(token)) = (check_is_on, &profile.refresh_token) {
            OidcRefreshTokenKeepingService::keep(user_id, provider_key, &profile.subject, &token.value).await?;
        }
        Ok(OidcCallbackOutcome::Linked {
            provider: provider_label.to_owned(),
        })
    }
}

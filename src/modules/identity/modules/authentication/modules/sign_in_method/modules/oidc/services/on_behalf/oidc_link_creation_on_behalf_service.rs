use laravel::http::Response;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::FactorStepUpQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::callback;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationCodeFlowService, OidcProviderQueryService, OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, StepUpAction};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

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
        let user_id = self.actor.user_id().ok_or_else(|| laravel::abort(403))?;
        laravel::abort_unless(OidcSignInQueryService::can_sign_in().await?.is_allowed(), 404)?;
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
}

use laravel::prelude::Session;
use laravel::str::Uuid;

use super::OidcLinkCreationOnBehalfService;
use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackOutcome, OidcCallbackQuery, OidcProviderError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcEmailNotVouched;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::callback;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAccountCreationService, OidcAuthorizationCodeFlowService, OidcAuthorizationService, OidcProviderQueryService,
    OidcRefreshTokenKeepingService, OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::{AuthenticationSignInMethodKind, SignInDoorService, Visitor};
use crate::modules::identity::modules::user::UserUpdateOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Signing in with a provider's profile, for an actor: it asks the authorization service and the method's own rule, finds or creates the account, and goes through
/// the sign-in door.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSignInCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcSignInCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Where the provider with this key sends the visitor back. The account is found by the provider's key and its id for the person; at the first sign-in it is
    /// found by the verified email, or made. Not found where OpenID Connect is not switched on, or the provider cannot be used.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn callback(
        &self,
        session: &Session,
        visitor: &Visitor,
        key: &str,
        query: OidcCallbackQuery,
    ) -> laravel::Result<OidcCallbackOutcome> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                OidcAuthorizationService::may_sign_in_any_oidc(self.actor),
                OidcSignInQueryService::can_sign_in().await?,
            ])
            .is_allowed(),
            404,
        )?;
        let provider = OidcProviderQueryService::find_active(key)
            .await?
            .ok_or_else(|| laravel::abort(404))?;
        let callback_path = RoutePathQueryService::of(callback, provider.key.clone())?;
        let profile = match OidcAuthorizationCodeFlowService::profile(
            session,
            &provider,
            &callback_path,
            query.code.as_deref(),
            query.state.as_deref(),
        )
        .await
        {
            Ok(profile) => profile,
            Err(OidcProviderError::Denied) => return Ok(OidcCallbackOutcome::Denied),
            Err(OidcProviderError::Failed(why)) => {
                crate::log_event!(warn, "oidc.sign_in_failed", provider = %provider.key, %why);
                return Ok(OidcCallbackOutcome::Refused);
            }
            Err(OidcProviderError::NotConfigured) => return Ok(OidcCallbackOutcome::Refused),
        };
        // A signed-in person connecting the provider to their own account: nothing is signed in, and nothing is matched by an address.
        if let Some(connecting_user_id) = profile.connecting_user_id.clone() {
            return OidcLinkCreationOnBehalfService::new(self.actor)
                .finish(session, &provider.key, &provider.label, &profile, &connecting_user_id)
                .await;
        }
        let vouched = profile.email_verified || provider.trust_email;
        let verified_email = profile.email.as_deref().filter(|_| vouched);
        // Signing in: nobody is signed in as anyone yet, whoever else this browser may be signed in as.
        let signing_in = Actor::anonymous();
        let user_id = Self::find_or_make_account(
            &signing_in,
            &provider.key,
            &profile.subject,
            verified_email,
            profile.name.as_deref(),
        )
        .await?;
        if let Some(user_id) = user_id {
            // With an admin group set, the provider's word about the group decides whether the person is an admin, at every sign-in.
            if !provider.admin_group.is_empty() {
                UserUpdateOnBehalfService::new(&signing_in)
                    .follow_provider_admin(user_id, profile.groups.contains(&provider.admin_group))
                    .await
                    .map_err(laravel::Error::from)?;
            }
            // The provider brings its own second factor.
            let next = SignInDoorService::complete_with_two_factors(
                session,
                user_id,
                AuthenticationSignInMethodKind::named("oidc"),
                visitor,
            )
            .await?;
            if let Some(to) = next.destination() {
                // So that the provider can be asked later whether the person may still sign in.
                if let Some(token) = &profile.refresh_token {
                    OidcRefreshTokenKeepingService::keep(user_id, &provider.key, &profile.subject, &token.value)
                        .await?;
                }
                return Ok(OidcCallbackOutcome::SignedIn { to });
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("oidc"), user_id, visitor).await?;
        // Nobody was found or made because the provider would not vouch for an address: say so where somebody can act on it, and to the person.
        if user_id.is_none() && !vouched && profile.email.is_some() {
            crate::log_event!(
                warn,
                "oidc.email_not_vouched",
                provider = %provider.key,
                "a person signed in at the provider but it did not vouch for their address (email_verified is not true), so no account was made or linked: set the provider up to say it is verified, or, for a provider the deployment sets in its environment and a sign-in the company runs, OIDC_<KEY>_TRUST_EMAIL=true (a provider added on the page has no such option)"
            );
            // Nobody is signed in as anyone yet, whoever else this browser may be signed in as: the entry does not name them.
            ActivityCreationService::record(
                &signing_in,
                &OidcEmailNotVouched {
                    provider: provider.key.clone(),
                },
            )
            .await?;
            return Ok(OidcCallbackOutcome::NotVouched);
        }
        Ok(OidcCallbackOutcome::Refused)
    }

    /// The account linked to the provider's key and id; else the account with the verified email, now linked; else a new one. A provider makes accounts at the first
    /// sign-in whatever the sign-up setting says: it decides who comes in.
    async fn find_or_make_account(
        actor: &Actor,
        key: &str,
        subject: &str,
        verified_email: Option<&str>,
        name: Option<&str>,
    ) -> laravel::Result<Option<Uuid>> {
        if let Some(user_id) = OidcSignInQueryService::user_for(key, subject).await? {
            return Ok(Some(user_id));
        }
        OidcAccountCreationService::from_profile(actor, key, subject, verified_email, name).await
    }
}

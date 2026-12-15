use laravel::auth::social::{self, Provider};
use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcCallbackOutcome;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAccountCreationService, OidcAuthorizationService, OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::{
    AuthenticationConfig, AuthenticationSignInMethodKind, SignInDoorService, Visitor,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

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

    /// Where the provider sends the visitor back. The account is found by the provider's user id. Not found where OIDC is
    /// not switched on.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn callback(
        &self,
        session: &Session,
        visitor: &Visitor,
        provider: Provider,
    ) -> laravel::Result<OidcCallbackOutcome> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                OidcAuthorizationService::may_sign_in_any_oidc(self.actor),
                OidcSignInQueryService::can_sign_in(),
            ])
            .is_allowed(),
            404,
        )?;
        let profile = match social::user(provider).await {
            Ok(profile) => profile,
            Err(social::Error::Denied) => return Ok(OidcCallbackOutcome::Denied),
            Err(error) => return Err(error.into()),
        };
        let provider_name = profile.provider.to_string();
        let user_id = match OidcSignInQueryService::user_for(&provider_name, &profile.id).await? {
            Some(user_id) => Some(user_id),
            // Nobody is linked. With open sign-up the provider's verified profile may create an account; otherwise the person must link from their settings.
            None if laravel::config().section::<AuthenticationConfig>().open_sign_up() => {
                OidcAccountCreationService::from_profile(
                    &provider_name,
                    &profile.id,
                    profile.verified_email(),
                    profile.name.as_deref(),
                )
                .await?
            }
            None => None,
        };
        if let Some(user_id) = user_id {
            // The provider brings its own second factor.
            let next = SignInDoorService::complete_with_two_factors(
                session,
                user_id,
                AuthenticationSignInMethodKind::Oidc,
                visitor,
            )
            .await?;
            if let Some(to) = next.destination() {
                return Ok(OidcCallbackOutcome::SignedIn { to });
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::Oidc, user_id, visitor).await?;
        Ok(OidcCallbackOutcome::Refused)
    }
}

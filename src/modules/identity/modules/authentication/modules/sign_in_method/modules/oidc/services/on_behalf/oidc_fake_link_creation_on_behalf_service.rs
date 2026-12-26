use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcFakeOutcome;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcFakeLinkCreationService,
};
use crate::modules::identity::modules::authentication::{AuthenticationSignInMethodKind, SignInDoorService, Visitor};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Signing in as a chosen user through the fake provider, for an actor: it asks the authorization service and the method's own rule, links, and goes through the door.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcFakeLinkCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcFakeLinkCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Signs in as the user with this email, linking the fake provider to them the first time. Not found where the fake
    /// provider does not exist.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn sign_in_as(
        &self,
        session: &Session,
        visitor: &Visitor,
        email: &str,
    ) -> laravel::Result<OidcFakeOutcome> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                OidcAuthorizationService::may_sign_in_any_fake_oidc(self.actor),
                OidcFakeLinkCreationService::can_sign_in_as(),
            ])
            .is_allowed(),
            404,
        )?;
        let Some(user_id) = OidcFakeLinkCreationService::link_chosen(self.actor, email).await? else {
            return Ok(OidcFakeOutcome::UnknownUser);
        };
        // The provider brings its own second factor.
        let next = SignInDoorService::complete_with_two_factors(
            session,
            user_id,
            AuthenticationSignInMethodKind::named("oidc"),
            visitor,
        )
        .await?;
        Ok(match next.destination() {
            Some(to) => OidcFakeOutcome::SignedIn { to },
            None => OidcFakeOutcome::Refused,
        })
    }
}

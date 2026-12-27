use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::{
    MagicLinkAuthorizationService, MagicLinkConsumeUpdateService,
};
use crate::modules::identity::modules::authentication::{
    AuthenticationSignInMethodKind, SignInDoorService, SignInNext, Visitor,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Using a sign-in link for an actor: it asks the authorization service and the method's own rule, consumes the link, and goes through the sign-in door.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkConsumeUpdateOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> MagicLinkConsumeUpdateOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Signs the visitor in with the link; whether it worked. A refused or failed attempt is logged.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn consume(
        &self,
        session: &Session,
        visitor: &Visitor,
        token: &str,
    ) -> laravel::Result<SignInNext> {
        if !ActionCheck::first_refusal([
            MagicLinkAuthorizationService::may_sign_in_any_magic_link(self.actor),
            MagicLinkConsumeUpdateService::can_sign_in().await?,
        ])
        .is_allowed()
        {
            return Ok(SignInNext::Refused);
        }
        let proven = MagicLinkConsumeUpdateService::consume(token).await?;
        if let Some(user_id) = proven {
            let next = SignInDoorService::complete(
                session,
                user_id,
                AuthenticationSignInMethodKind::named("magic_link"),
                visitor,
            )
            .await?;
            if next != SignInNext::Refused {
                return Ok(next);
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("magic_link"), proven, visitor).await?;
        Ok(SignInNext::Refused)
    }
}

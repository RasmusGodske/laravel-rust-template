use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::{
    PasswordAuthorizationService, PasswordVerifyQueryService,
};
use crate::modules::identity::modules::authentication::{
    AuthenticationSignInMethodKind, SignInDoorService, SignInNext, Visitor,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Signing in with a password, for an actor: it asks the authorization service and the method's own rule, verifies, and goes through the sign-in door.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordVerifyQueryOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> PasswordVerifyQueryOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Signs the visitor in when the email and password match; whether it worked. A failed attempt is logged.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn sign_in(
        &self,
        session: &Session,
        visitor: &Visitor,
        email: &str,
        password: &str,
    ) -> laravel::Result<SignInNext> {
        if !ActionCheck::first_refusal([
            PasswordAuthorizationService::may_sign_in_any_password(self.actor),
            PasswordVerifyQueryService::can_sign_in().await?,
        ])
        .is_allowed()
        {
            return Ok(SignInNext::Refused);
        }
        let proven = PasswordVerifyQueryService::verify(email, password).await?;
        if let Some(user_id) = proven {
            let next = SignInDoorService::complete(
                session,
                user_id,
                AuthenticationSignInMethodKind::named("password"),
                visitor,
            )
            .await?;
            if next != SignInNext::Refused {
                return Ok(next);
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("password"), proven, visitor).await?;
        Ok(SignInNext::Refused)
    }
}

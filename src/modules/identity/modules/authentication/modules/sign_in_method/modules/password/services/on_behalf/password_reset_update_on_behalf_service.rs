use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::{
    PasswordAuthorizationService, PasswordResetUpdateService, PasswordVerifyQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Choosing a new password with a reset link, for an actor: it asks the authorization service and the method's own rule, then resets.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordResetUpdateOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> PasswordResetUpdateOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Whether the link was live and the password is now set.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn reset(
        &self,
        token: &str,
        new_password: &str,
    ) -> laravel::Result<bool> {
        if !ActionCheck::first_refusal([
            PasswordAuthorizationService::may_sign_in_any_password(self.actor),
            PasswordVerifyQueryService::can_sign_in().await?,
        ])
        .is_allowed()
        {
            return Ok(false);
        }
        Ok(PasswordResetUpdateService::reset(token, new_password).await?.is_some())
    }
}

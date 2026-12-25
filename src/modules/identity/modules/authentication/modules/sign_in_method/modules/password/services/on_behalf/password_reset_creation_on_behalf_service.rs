use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::{
    PasswordAuthorizationService, PasswordResetCreationService, PasswordVerifyQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Asking for a reset link, for an actor: it asks the authorization service and the method's own rule, then sends the link.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordResetCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> PasswordResetCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Sends a reset link when the email belongs to a user who can sign in. The caller answers the same either way.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn request(
        &self,
        email: &str,
    ) -> laravel::Result<()> {
        if !ActionCheck::first_refusal([
            PasswordAuthorizationService::may_sign_in_any_password(self.actor),
            PasswordVerifyQueryService::can_sign_in().await?,
        ])
        .is_allowed()
        {
            return Ok(());
        }
        let base = laravel::config().app.url.trim_end_matches('/').to_owned();
        PasswordResetCreationService::request(email, &base).await
    }
}

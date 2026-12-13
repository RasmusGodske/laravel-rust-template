use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::{
    MagicLinkAuthorizationService, MagicLinkConsumeUpdateService, MagicLinkRequestCreationService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Asking for a sign-in link, for an actor: it asks the authorization service and the method's own rule, then sends the link.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkRequestCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> MagicLinkRequestCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Sends a link when the email belongs to a user who can use one. The caller answers the same either way.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn request(
        &self,
        email: &str,
    ) -> laravel::Result<()> {
        if !ActionCheck::first_refusal([
            MagicLinkAuthorizationService::may_sign_in_any_magic_link(self.actor),
            MagicLinkConsumeUpdateService::can_sign_in(),
        ])
        .is_allowed()
        {
            return Ok(());
        }
        let base = laravel::config().app.url.trim_end_matches('/').to_owned();
        MagicLinkRequestCreationService::request(email, &base).await
    }
}

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenConsumeUpdateService};

/// Using a sign-in link, once.
pub struct EmailLinkConsumeUpdateOnBehalfService<'a> {
    _actor: &'a Actor,
}

impl<'a> EmailLinkConsumeUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    /// Uses a sign-in link: who it proves, or nobody when it is unknown, expired or used.
    pub async fn consume_sign_in_link(&self, secret: &str) -> laravel::Result<Option<Uuid>> {
        LinkTokenConsumeUpdateService::consume(secret, LinkPurpose::SignIn).await
    }
}

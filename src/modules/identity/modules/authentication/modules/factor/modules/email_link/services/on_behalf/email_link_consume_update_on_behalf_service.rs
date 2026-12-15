use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenConsumeUpdateService, LinkTokenUsabilityQueryService};
use crate::modules::identity::modules::actor::Actor;

/// Using a sign-in link, once, and asking whether one still works (the confirm page does not use it up).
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

    pub async fn sign_in_link_is_usable(&self, secret: &str) -> laravel::Result<bool> {
        LinkTokenUsabilityQueryService::is_usable(secret, LinkPurpose::SignIn).await
    }

    pub async fn second_factor_link_is_usable(&self, secret: &str) -> laravel::Result<bool> {
        LinkTokenUsabilityQueryService::is_usable(secret, LinkPurpose::SecondFactor).await
    }
}

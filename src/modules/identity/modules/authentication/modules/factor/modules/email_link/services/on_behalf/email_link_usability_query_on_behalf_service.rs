use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenUsabilityQueryService};

/// Asking whether a link still works, without using it up (the confirm page asks before the button is pressed).
pub struct EmailLinkUsabilityQueryOnBehalfService<'a> {
    _actor: &'a Actor,
}

impl<'a> EmailLinkUsabilityQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    pub async fn sign_in_link_is_usable(&self, secret: &str) -> laravel::Result<bool> {
        LinkTokenUsabilityQueryService::is_usable(secret, LinkPurpose::SignIn).await
    }

    pub async fn second_factor_link_is_usable(&self, secret: &str) -> laravel::Result<bool> {
        LinkTokenUsabilityQueryService::is_usable(secret, LinkPurpose::SecondFactor).await
    }
}

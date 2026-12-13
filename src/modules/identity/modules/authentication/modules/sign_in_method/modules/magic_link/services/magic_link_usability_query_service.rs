use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenUsabilityQueryService};

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkUsabilityQueryService;

impl MagicLinkUsabilityQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn link_is_usable(
        secret: &str,
    ) -> laravel::Result<bool> {
        LinkTokenUsabilityQueryService::is_usable(secret, LinkPurpose::SignIn).await
    }
}

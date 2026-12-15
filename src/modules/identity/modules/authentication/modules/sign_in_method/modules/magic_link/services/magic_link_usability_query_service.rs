use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::EmailLinkUsabilityQueryOnBehalfService;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkUsabilityQueryService;

impl MagicLinkUsabilityQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn link_is_usable(
        secret: &str,
    ) -> laravel::Result<bool> {
        EmailLinkUsabilityQueryOnBehalfService::new(&Actor::anonymous())
            .sign_in_link_is_usable(secret)
            .await
    }
}

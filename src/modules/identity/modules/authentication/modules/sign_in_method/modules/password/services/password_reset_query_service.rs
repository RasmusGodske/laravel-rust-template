use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenUsabilityQueryService};

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordResetQueryService;

impl PasswordResetQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn link_is_usable(
        secret: &str,
    ) -> laravel::Result<bool> {
        LinkTokenUsabilityQueryService::is_usable(secret, LinkPurpose::PasswordReset).await
    }
}

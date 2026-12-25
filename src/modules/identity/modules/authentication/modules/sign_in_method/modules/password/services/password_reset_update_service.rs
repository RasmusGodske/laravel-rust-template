use laravel::str::Uuid;

use super::{PasswordSignInUpdateService, PasswordVerifyQueryService};
use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenConsumeUpdateService};

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordResetUpdateService;

impl PasswordResetUpdateService {
    /// Uses a reset link to set a new password. Whoever holds a live link may, where the method is switched on.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn reset(
        secret: &str,
        new_password: &str,
    ) -> laravel::Result<Option<Uuid>> {
        if !PasswordVerifyQueryService::can_sign_in().await?.is_allowed() {
            return Ok(None);
        }
        let Some(user_id) = LinkTokenConsumeUpdateService::consume(secret, LinkPurpose::PasswordReset).await? else {
            return Ok(None);
        };
        PasswordSignInUpdateService::set(user_id, new_password).await?;
        Ok(Some(user_id))
    }
}

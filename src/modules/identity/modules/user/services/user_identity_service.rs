use laravel::str::Uuid;

use super::UserQueryService;
use crate::modules::identity::modules::user::data::UserIdentity;

/// What sign-in needs before any actor exists: look a user up. It answers with data, never a model, and does not care who asks.
pub struct UserIdentityService;

impl UserIdentityService {
    pub async fn find_by_email(email: &str) -> laravel::Result<Option<UserIdentity>> {
        Ok(UserQueryService::find_by_email(&email.trim().to_lowercase())
            .await?
            .map(|user| UserIdentity::from_model(&user)))
    }

    pub async fn find(id: Uuid) -> laravel::Result<Option<UserIdentity>> {
        Ok(UserQueryService::find(id)
            .await?
            .map(|user| UserIdentity::from_model(&user)))
    }
}

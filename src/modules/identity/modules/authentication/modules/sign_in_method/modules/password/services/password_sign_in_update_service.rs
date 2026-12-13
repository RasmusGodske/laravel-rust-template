use laravel::model::update;
use laravel::str::Uuid;

use super::{PasswordSignInCreationService, PasswordSignInQueryService};

/// The one place a password is set.
pub struct PasswordSignInUpdateService;

impl PasswordSignInUpdateService {
    /// Sets the user's password: changes the hash, or makes the row the first time.
    pub async fn set(user_id: Uuid, plain: &str) -> laravel::Result<()> {
        match PasswordSignInQueryService::of_user(user_id).await? {
            Some(mut row) => {
                update!(row { password_hash: plain }).await?;
            }
            None => PasswordSignInCreationService::create(user_id, plain).await?,
        }
        Ok(())
    }
}

use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::models::PasswordSignIn;

/// The one place a password sign-in row is deleted.
pub struct PasswordSignInDeletionService;

impl PasswordSignInDeletionService {
    pub async fn forget(user_id: Uuid) -> laravel::Result<()> {
        PasswordSignIn::query()
            .filter(PasswordSignIn::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }
}

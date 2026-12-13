use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::models::PasswordSignIn;

/// The one place a password sign-in row is created.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordSignInCreationService;

impl PasswordSignInCreationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn create(
        user_id: Uuid,
        plain: &str,
    ) -> laravel::Result<()> {
        create!(PasswordSignIn {
            user_id,
            password_hash: plain,
        })
        .await?;
        Ok(())
    }
}

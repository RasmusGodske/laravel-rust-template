use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::models::AuthenticatorSecret;

/// The one place secrets are deleted: a person's unconfirmed one, and all of them when a user is erased.
pub struct AuthenticatorSecretDeletionService;

impl AuthenticatorSecretDeletionService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn forget_unconfirmed(
        user_id: Uuid,
    ) -> laravel::Result<()> {
        AuthenticatorSecret::query()
            .filter(AuthenticatorSecret::user_id.eq(user_id) & AuthenticatorSecret::confirmed.eq(false))
            .delete()
            .await?;
        Ok(())
    }

    /// Forgets everything of a user (erasing them).
    pub async fn forget_user(user_id: Uuid) -> laravel::Result<()> {
        AuthenticatorSecret::query()
            .filter(AuthenticatorSecret::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }

    /// Forgets the secret of one factor (it was retired long ago).
    pub async fn forget_factor(factor_id: Uuid) -> laravel::Result<()> {
        AuthenticatorSecret::query()
            .filter(AuthenticatorSecret::factor_id.eq(factor_id))
            .delete()
            .await?;
        Ok(())
    }
}

use laravel::model::create;
use laravel::str::Uuid;

use super::AuthenticatorSecretDeletionService;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::models::AuthenticatorSecret;

/// The one place an authenticator secret is made. It is stored encrypted.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorSecretCreationService;

impl AuthenticatorSecretCreationService {
    /// A new, unconfirmed secret for the person, in place of any earlier one they never confirmed. `secret` is its base32 text.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn begin(
        user_id: Uuid,
        secret: &str,
    ) -> laravel::Result<AuthenticatorSecret> {
        AuthenticatorSecretDeletionService::forget_unconfirmed(user_id).await?;
        let secret_encrypted = laravel::crypt::encrypt_string(secret)?;
        create!(AuthenticatorSecret {
            user_id,
            secret_encrypted,
            confirmed: false,
        })
        .await
    }
}

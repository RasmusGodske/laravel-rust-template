use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::models::AuthenticatorSecret;

/// Every read of authenticator secrets. It does not care who asks.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorSecretQueryService;

impl AuthenticatorSecretQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn unconfirmed_of_user(
        user_id: Uuid,
    ) -> laravel::Result<Option<AuthenticatorSecret>> {
        AuthenticatorSecret::query()
            .filter(AuthenticatorSecret::user_id.eq(user_id) & AuthenticatorSecret::confirmed.eq(false))
            .order_by(AuthenticatorSecret::created_at.desc())
            .first()
            .await
    }

    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn of_factor(
        factor_id: Uuid,
    ) -> laravel::Result<Option<AuthenticatorSecret>> {
        AuthenticatorSecret::query()
            .filter(AuthenticatorSecret::factor_id.eq(factor_id))
            .first()
            .await
            .map(|row| row.filter(|secret| !secret.secret_encrypted.is_empty()))
    }

    /// The secret as base32 text. A value that cannot be decrypted (a lost key) reads as no secret.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn plain(
        secret: &AuthenticatorSecret,
    ) -> Option<String> {
        laravel::crypt::decrypt_string(&secret.secret_encrypted).ok()
    }
}

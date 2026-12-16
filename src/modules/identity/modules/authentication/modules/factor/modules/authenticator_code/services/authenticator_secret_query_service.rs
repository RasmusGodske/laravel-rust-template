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
        Some(secret.secret_encrypted.to_string()).filter(|plain| !plain.is_empty())
    }

    /// How many stored secrets were encrypted with a previous key.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn count_on_previous_key()
    -> laravel::Result<u64> {
        let all = AuthenticatorSecret::query().get().await?;
        Ok(all
            .iter()
            .filter(|secret| secret.secret_encrypted.uses_previous_key())
            .count() as u64)
    }

    /// Up to `limit` secrets after the id `after`, in id order.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn page_after(
        after: Option<Uuid>,
        limit: usize,
    ) -> laravel::Result<Vec<AuthenticatorSecret>> {
        let query = AuthenticatorSecret::query();
        let query = match after {
            Some(after) => query.filter(AuthenticatorSecret::id.gt(after)),
            None => query,
        };
        query
            .order_by(AuthenticatorSecret::id.asc())
            .limit(limit as u64)
            .get()
            .await
    }
}

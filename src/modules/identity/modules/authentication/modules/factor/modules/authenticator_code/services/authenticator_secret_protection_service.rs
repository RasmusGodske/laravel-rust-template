use laravel::str::Uuid;

use super::{AuthenticatorSecretQueryService, AuthenticatorSecretUpdateService};

/// The column's part of a key rotation: how many values use a previous key, and re-encrypting a batch.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorSecretProtectionService;

impl AuthenticatorSecretProtectionService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn count_on_previous_key()
    -> laravel::Result<u64> {
        AuthenticatorSecretQueryService::count_on_previous_key().await
    }

    /// Re-encrypts up to `limit` secrets after `after`; answers where to resume, or nothing at the end.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn reencrypt_from(
        after: Option<String>,
        limit: usize,
    ) -> laravel::Result<Option<String>> {
        let after = after.and_then(|position| position.parse::<Uuid>().ok());
        let page = AuthenticatorSecretQueryService::page_after(after, limit).await?;
        let last = page.last().map(|secret| secret.id);
        let full = page.len() == limit;
        for secret in page {
            AuthenticatorSecretUpdateService::reencrypt(secret).await?;
        }
        Ok(if full { last.map(|id| id.to_string()) } else { None })
    }
}

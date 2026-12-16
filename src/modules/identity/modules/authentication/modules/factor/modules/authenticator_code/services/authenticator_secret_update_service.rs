use laravel::model::update;
use laravel::str::Uuid;

use super::AuthenticatorSecretQueryService;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::models::AuthenticatorSecret;

/// Every change to a secret: confirmed, a code used, cleared when its factor is retired.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorSecretUpdateService;

impl AuthenticatorSecretUpdateService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn confirm(
        mut secret: AuthenticatorSecret,
        factor_id: Uuid,
        step: i64,
    ) -> laravel::Result<()> {
        update!(secret {
            factor_id: Some(factor_id) as Option<Uuid>,
            confirmed: true,
            last_used_step: Some(step) as Option<i64>,
        })
        .await?;
        Ok(())
    }

    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn used(
        mut secret: AuthenticatorSecret,
        step: i64,
    ) -> laravel::Result<()> {
        update!(secret {
            last_used_step: Some(step) as Option<i64>
        })
        .await?;
        Ok(())
    }

    /// The factor was retired: the secret is useless, so it is blanked.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn clear_of_factor(
        factor_id: Uuid,
    ) -> laravel::Result<()> {
        if let Some(mut secret) = AuthenticatorSecret::query()
            .filter(AuthenticatorSecret::factor_id.eq(factor_id))
            .first()
            .await?
        {
            update!(secret { secret_encrypted: "" }).await?;
        }
        Ok(())
    }

    /// Writes the secret again, which encrypts it with the current key. Does nothing for one already on it.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn reencrypt(
        mut secret: AuthenticatorSecret,
    ) -> laravel::Result<bool> {
        if !secret.secret_encrypted.uses_previous_key() {
            return Ok(false);
        }
        let plain = secret.secret_encrypted.to_string();
        update!(secret {
            secret_encrypted: plain
        })
        .await?;
        Ok(true)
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
            Self::reencrypt(secret).await?;
        }
        Ok(if full { last.map(|id| id.to_string()) } else { None })
    }
}

use laravel::time::{Timestamp, ToSpan};

use super::FactorDeletionService;
use crate::modules::identity::modules::authentication::modules::factor::models::{Factor, FactorChange, FactorUse};
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::AuthenticatorSecretDeletionService;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::EmailCodeChallengeDeletionService;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::PasskeyDeletionService;

/// What the factors keep past the time records are kept: uses, changes, challenges and codes, and factors retired that long ago.
pub struct FactorRetentionService;

impl FactorRetentionService {
    /// Deletes what is older than \`days\`. Answers how many rows went.
    pub async fn delete_older_than(days: i64) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        let mut deleted = FactorUse::query().filter(FactorUse::created_at.lt(cutoff)).delete().await?;
        deleted += FactorChange::query().filter(FactorChange::created_at.lt(cutoff)).delete().await?;
        deleted += EmailCodeChallengeDeletionService::delete_older_than(days).await?;
        deleted += PasskeyDeletionService::delete_challenges_older_than(days).await?;
        let retired = Factor::query()
            .filter(Factor::retired_at.is_not_null() & Factor::retired_at.lt(cutoff))
            .get()
            .await?;
        for factor in retired {
            AuthenticatorSecretDeletionService::forget_factor(factor.id).await?;
            PasskeyDeletionService::forget_factor(factor.id).await?;
            deleted += FactorDeletionService::delete_factor(factor.id).await?;
        }
        Ok(deleted)
    }
}

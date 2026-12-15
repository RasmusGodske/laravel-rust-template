use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::FactorQueryService;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::models::{
    PasskeyChallenge, PasskeyCredential,
};

/// The one place a person's passkey data is deleted: used when a user is erased. The factor rows are the factor module's own.
pub struct PasskeyDeletionService;

impl PasskeyDeletionService {
    /// Deletes the public keys of every passkey the person ever set up (retired ones too) and their open challenges.
    pub async fn forget_user(user_id: Uuid) -> laravel::Result<()> {
        let factors = FactorQueryService::all_of_user(user_id).await?;
        for factor in factors {
            PasskeyCredential::query()
                .filter(PasskeyCredential::factor_id.eq(factor.id))
                .delete()
                .await?;
        }
        PasskeyChallenge::query()
            .filter(PasskeyChallenge::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }

    /// Deletes the public key of one factor (it was retired long ago).
    pub async fn forget_factor(factor_id: Uuid) -> laravel::Result<()> {
        PasskeyCredential::query()
            .filter(PasskeyCredential::factor_id.eq(factor_id))
            .delete()
            .await?;
        Ok(())
    }

    /// Deletes the challenges made more than `days` ago: they expired within minutes.
    pub async fn delete_challenges_older_than(days: i64) -> laravel::Result<u64> {
        let cutoff: laravel::time::Timestamp = (laravel::now() - laravel::time::ToSpan::days(days)).into();
        PasskeyChallenge::query()
            .filter(PasskeyChallenge::created_at.lt(cutoff))
            .delete()
            .await
    }
}

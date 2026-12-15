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
}

use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::models::{Factor, FactorChange, FactorUse};
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::AuthenticatorSecretDeletionService;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::EmailCodeChallengeDeletionService;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::PasskeyDeletionService;

/// Everything the factors hold for a user, as one call: used when a user is erased. Names such as "Martin's iPhone" are personal
/// data, so retired factors go too, and with them their history.
pub struct FactorDeletionService;

impl FactorDeletionService {
    pub async fn forget_user(user_id: Uuid) -> laravel::Result<()> {
        AuthenticatorSecretDeletionService::forget_user(user_id).await?;
        EmailCodeChallengeDeletionService::forget_user(user_id).await?;
        PasskeyDeletionService::forget_user(user_id).await?;
        Factor::query().filter(Factor::user_id.eq(user_id)).delete().await?;
        FactorUse::query()
            .filter(FactorUse::user_id.eq(user_id))
            .delete()
            .await?;
        FactorChange::query()
            .filter(FactorChange::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }

    /// Deletes one factor row.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn delete_factor(
        factor_id: Uuid,
    ) -> laravel::Result<u64> {
        Factor::query().filter(Factor::id.eq(factor_id)).delete().await
    }

    /// Deletes the uses made before `cutoff`.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn delete_uses_before(
        cutoff: laravel::time::Timestamp,
    ) -> laravel::Result<u64> {
        FactorUse::query()
            .filter(FactorUse::created_at.lt(cutoff))
            .delete()
            .await
    }

    /// Deletes the changes made before `cutoff`.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn delete_changes_before(
        cutoff: laravel::time::Timestamp,
    ) -> laravel::Result<u64> {
        FactorChange::query()
            .filter(FactorChange::created_at.lt(cutoff))
            .delete()
            .await
    }
}

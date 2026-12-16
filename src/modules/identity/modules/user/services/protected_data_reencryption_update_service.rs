use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::events::ProtectedDataReencrypted;
use crate::modules::support::modules::runtime::modules::protected_data::ProtectedDataUpdateService;

/// An administrator's re-encryption of the protected values, with its entry in the activity log in the same transaction.
pub(in crate::modules::identity::modules::user) struct ProtectedDataReencryptionUpdateService;

impl ProtectedDataReencryptionUpdateService {
    /// Moves up to `batch_count` batches to the current key and records who did. Answers whether more is left.
    pub(in crate::modules::identity::modules::user) async fn reencrypt(
        actor: &Actor,
        batch_count: u32,
    ) -> laravel::Result<bool> {
        laravel::db::transaction(async |_| {
            let more = ProtectedDataUpdateService::reencrypt_batches(batch_count).await?;
            ActivityCreationService::record(actor, &ProtectedDataReencrypted).await?;
            Ok::<_, laravel::Error>(more)
        })
        .await
    }
}

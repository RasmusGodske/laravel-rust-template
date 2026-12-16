use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserError;
use crate::modules::identity::modules::user::events::ProtectedDataReencrypted;
use crate::modules::identity::modules::user::services::UserAuthorizationService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::protected_data::ProtectedDataUpdateService;

/// Moving encrypted values to the current key, for an actor: only an administrator may. `support` knows no actors, so the question
/// is asked here, before the protected-data update service runs.
pub struct ProtectedDataUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ProtectedDataUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor re-encrypt values?
    pub async fn reencrypt_check(&self) -> ActionCheck {
        UserAuthorizationService::may_manage_any_user(self.actor).await
    }

    /// Moves up to `batches` batches of values to the current key. Answers whether more is left.
    pub async fn reencrypt(&self, batches: u32) -> Result<bool, UserError> {
        if let Some(refusal) = self.reencrypt_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        let actor = self.actor;
        Ok(laravel::db::transaction(async |_| {
            let more = ProtectedDataUpdateService::reencrypt_batches(batches).await?;
            ActivityCreationService::record(actor, &ProtectedDataReencrypted).await?;
            Ok::<_, laravel::Error>(more)
        })
        .await?)
    }
}

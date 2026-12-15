use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserError;
use crate::modules::identity::modules::user::services::UserAuthorizationService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::protected_data::{
    ProtectedColumnStatus, ProtectedDataQueryService, ProtectedDataUpdateService,
};

/// Looking after the encrypted values for an actor: only an administrator may read how many use a previous key, or move them to the
/// current one. `support` knows no actors, so the question is asked here, before the protected-data services run.
pub struct ProtectedDataMaintenanceOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ProtectedDataMaintenanceOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor look after the encrypted values?
    pub async fn maintain_check(&self) -> ActionCheck {
        UserAuthorizationService::may_manage_any_user(self.actor).await
    }

    /// How many encrypted values of each column still use a previous key.
    pub async fn status(&self) -> Result<Vec<ProtectedColumnStatus>, UserError> {
        if let Some(refusal) = self.maintain_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        Ok(ProtectedDataQueryService::status().await?)
    }

    /// Moves up to `batches` batches of values to the current key. Answers whether more is left.
    pub async fn reencrypt(&self, batches: u32) -> Result<bool, UserError> {
        if let Some(refusal) = self.maintain_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        for _ in 0..batches {
            if !ProtectedDataUpdateService::reencrypt_batch(200).await? {
                return Ok(false);
            }
        }
        Ok(true)
    }
}

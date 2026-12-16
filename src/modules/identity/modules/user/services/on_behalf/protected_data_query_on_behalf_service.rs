use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserError;
use crate::modules::identity::modules::user::services::UserAuthorizationService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::protected_data::{
    ProtectedColumnStatus, ProtectedDataQueryService,
};

/// Reading how far a key rotation is, for an actor: only an administrator may. `support` knows no actors, so the question is asked
/// here, before the protected-data query service runs.
pub struct ProtectedDataQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ProtectedDataQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor read the status of the encrypted values?
    pub async fn column_statuses_check(&self) -> ActionCheck {
        UserAuthorizationService::may_manage_any_user(self.actor).await
    }

    /// How many encrypted values of each column still use a previous key.
    pub async fn column_statuses(&self) -> Result<Vec<ProtectedColumnStatus>, UserError> {
        if let Some(refusal) = self.column_statuses_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        Ok(ProtectedDataQueryService::column_statuses().await?)
    }
}

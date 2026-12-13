use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountError;
use crate::modules::identity::modules::service_account::services::{
    ServiceAccountAuthorizationService, ServiceAccountDeletionService, ServiceAccountQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// A service account going out for an actor: it asks the authorization service about this account, then the account's own
/// rule, then calls the deletion service (which disables it: an account is never deleted).
pub struct ServiceAccountDeletionOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ServiceAccountDeletionOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor disable service accounts at all?
    pub async fn disable_any_check(&self) -> ActionCheck {
        ServiceAccountAuthorizationService::may_disable_any_service_account(self.actor).await
    }

    /// May this actor disable this account, and may the account be disabled? The first refusal.
    pub async fn disable_check(&self, id: Uuid) -> Result<ActionCheck, ServiceAccountError> {
        let account = ServiceAccountQueryService::find(id)
            .await?
            .ok_or(ServiceAccountError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            ServiceAccountAuthorizationService::may_disable_this_service_account(self.actor, &account).await,
            ServiceAccountDeletionService::can_disable(&account),
        ]))
    }

    pub async fn disable(&self, id: Uuid) -> Result<(), ServiceAccountError> {
        if let Some(refusal) = self.disable_check(id).await?.refusal {
            return Err(ServiceAccountError::Refused(refusal));
        }
        let account = ServiceAccountQueryService::find(id)
            .await?
            .ok_or(ServiceAccountError::NotFound)?;
        ServiceAccountDeletionService::disable(self.actor, account).await?;
        Ok(())
    }
}

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountError;
use crate::modules::identity::modules::service_account::services::{
    ServiceAccountAuthorizationService, ServiceAccountQueryService, ServiceAccountUpdateService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Changing a service account for an actor: it asks the authorization service about this account, then the account's own
/// rule, then calls the update service.
pub struct ServiceAccountUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ServiceAccountUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor enable service accounts at all?
    pub async fn enable_any_check(&self) -> ActionCheck {
        ServiceAccountAuthorizationService::may_enable_any_service_account(self.actor).await
    }

    /// May this actor enable this account, and may the account be enabled? The first refusal.
    pub async fn enable_check(&self, id: Uuid) -> Result<ActionCheck, ServiceAccountError> {
        let account = ServiceAccountQueryService::find(id)
            .await?
            .ok_or(ServiceAccountError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            ServiceAccountAuthorizationService::may_enable_this_service_account(self.actor, &account).await,
            ServiceAccountUpdateService::can_enable(&account),
        ]))
    }

    pub async fn enable(&self, id: Uuid) -> Result<(), ServiceAccountError> {
        if let Some(refusal) = self.enable_check(id).await?.refusal {
            return Err(ServiceAccountError::Refused(refusal));
        }
        let account = ServiceAccountQueryService::find(id)
            .await?
            .ok_or(ServiceAccountError::NotFound)?;
        ServiceAccountUpdateService::enable(self.actor, account).await?;
        Ok(())
    }
}

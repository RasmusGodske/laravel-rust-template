use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::{
    ServiceAccountError, ServiceAccountInput, ServiceAccountRow,
};
use crate::modules::identity::modules::service_account::services::{
    ServiceAccountAuthorizationService, ServiceAccountCreationService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Creating a service account for an actor: it asks the authorization service, then calls the creation service.
pub struct ServiceAccountCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ServiceAccountCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor create service accounts at all?
    pub async fn create_any_check(&self) -> ActionCheck {
        ServiceAccountAuthorizationService::may_create_any_service_account(self.actor).await
    }

    pub async fn create(&self, input: ServiceAccountInput) -> Result<ServiceAccountRow, ServiceAccountError> {
        if let Some(refusal) = self.create_any_check().await.refusal {
            return Err(ServiceAccountError::Refused(refusal));
        }
        let account = ServiceAccountCreationService::create(self.actor, input).await?;
        Ok(ServiceAccountRow::from_model(&account))
    }
}

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::{ServiceAccountError, ServiceAccountRow};
use crate::modules::identity::modules::service_account::services::{
    ServiceAccountAuthorizationService, ServiceAccountQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading service accounts for an actor: it asks the authorization service, then the query service, and returns data.
pub struct ServiceAccountQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ServiceAccountQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor list service accounts at all?
    pub async fn list_any_check(&self) -> ActionCheck {
        ServiceAccountAuthorizationService::may_list_any_service_account(self.actor).await
    }

    pub async fn rows(&self) -> Result<Vec<ServiceAccountRow>, ServiceAccountError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(ServiceAccountError::Refused(refusal));
        }
        Ok(ServiceAccountQueryService::all_by_creation()
            .await?
            .iter()
            .map(ServiceAccountRow::from_model)
            .collect())
    }
}

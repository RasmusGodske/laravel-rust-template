use crate::modules::car::data::{CarError, CarInput, CarRow};
use crate::modules::car::models::Car;
use crate::modules::car::services::{CarAuthorizationService, CarCreationService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Creating a car for an actor: it asks the authorization service, then calls the creation service.
pub struct CarCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> CarCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor create cars at all? (Create has no record, so only the "any" form.)
    pub fn create_check(&self) -> ActionCheck {
        CarAuthorizationService::may_create_any_car(self.actor)
    }

    pub async fn create(&self, input: CarInput) -> Result<CarRow, CarError> {
        if let Some(refusal) = self.create_check().refusal {
            return Err(CarError::Refused(refusal));
        }
        let car: Car = CarCreationService::create(self.actor, input).await?;
        Ok(CarRow::from_model(&car))
    }
}

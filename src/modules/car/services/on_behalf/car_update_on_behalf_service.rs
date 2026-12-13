use laravel::str::Uuid;

use crate::modules::car::data::{CarError, CarInput, CarRow};
use crate::modules::car::services::{CarAuthorizationService, CarQueryService, CarUpdateService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Changing a car for an actor: authorization first, then the car's own rule, then the update service.
pub struct CarUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> CarUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor update cars at all? A page hides the control on a refusal.
    pub fn update_any_check(&self) -> ActionCheck {
        CarAuthorizationService::may_update_any_car(self.actor)
    }

    /// May this actor update this car, and may the car be updated? The first refusal; a page shows the control disabled with
    /// the refusal's message.
    pub async fn update_check(&self, id: Uuid) -> Result<ActionCheck, CarError> {
        let car = CarQueryService::find(id).await?.ok_or(CarError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            CarAuthorizationService::may_update_this_car(self.actor, &car),
            CarUpdateService::can_update(&car),
        ]))
    }

    pub async fn update(&self, id: Uuid, input: CarInput) -> Result<CarRow, CarError> {
        if let Some(refusal) = self.update_check(id).await?.refusal {
            return Err(CarError::Refused(refusal));
        }
        let car = CarQueryService::find(id).await?.ok_or(CarError::NotFound)?;
        let car = CarUpdateService::update(self.actor, car, input).await?;
        Ok(CarRow::from_model(&car))
    }
}

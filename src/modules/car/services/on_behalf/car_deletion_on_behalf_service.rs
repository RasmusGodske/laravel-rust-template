use laravel::str::Uuid;

use crate::modules::car::data::CarError;
use crate::modules::car::services::{CarAuthorizationService, CarDeletionService, CarQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Removing a car for an actor: authorization first, then the car's own rule, then the deletion service.
pub struct CarDeletionOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> CarDeletionOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor remove cars at all? A menu or a tool list hides it on a refusal.
    pub async fn delete_any_check(&self) -> ActionCheck {
        CarAuthorizationService::may_delete_any_car(self.actor).await
    }

    /// May this actor remove this car, and may the car be removed? The first refusal.
    pub async fn delete_check(&self, id: Uuid) -> Result<ActionCheck, CarError> {
        let car = CarQueryService::find(id).await?.ok_or(CarError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            CarAuthorizationService::may_delete_this_car(self.actor, &car).await,
            CarDeletionService::can_delete(&car),
        ]))
    }

    pub async fn delete(&self, id: Uuid) -> Result<(), CarError> {
        if let Some(refusal) = self.delete_check(id).await?.refusal {
            return Err(CarError::Refused(refusal));
        }
        let car = CarQueryService::find(id).await?.ok_or(CarError::NotFound)?;
        CarDeletionService::delete(self.actor, car).await
    }
}

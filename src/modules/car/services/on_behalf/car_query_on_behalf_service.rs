use laravel::str::Uuid;

use crate::modules::activity::{ActivityQueryOnBehalfService, ActivityRow, SubjectRef};
use crate::modules::car::data::{CarError, CarRow};
use crate::modules::car::events::CAR_SUBJECT;
use crate::modules::car::services::{CarAuthorizationService, CarQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading cars for an actor: it asks the authorization service, then the query service, and returns data.
pub struct CarQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> CarQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor list cars at all (menus, tool lists)?
    pub fn list_check(&self) -> ActionCheck {
        CarAuthorizationService::may_list_any_car(self.actor)
    }

    pub async fn rows(&self) -> Result<Vec<CarRow>, CarError> {
        if let Some(refusal) = self.list_check().refusal {
            return Err(CarError::Refused(refusal));
        }
        let cars = CarQueryService::all_by_name().await?;
        Ok(cars
            .iter()
            .filter(|car| CarAuthorizationService::may_view_this_car(self.actor, car).is_allowed())
            .map(CarRow::from_model)
            .collect())
    }

    pub async fn row(&self, id: Uuid) -> Result<CarRow, CarError> {
        let car = CarQueryService::find(id).await?.ok_or(CarError::NotFound)?;
        if let Some(refusal) = CarAuthorizationService::may_view_this_car(self.actor, &car).refusal {
            return Err(CarError::Refused(refusal));
        }
        Ok(CarRow::from_model(&car))
    }

    /// Everything that happened to a car, as far as the actor may see.
    pub async fn activity(&self, id: Uuid) -> Result<Vec<ActivityRow>, CarError> {
        self.row(id).await?;
        Ok(ActivityQueryOnBehalfService::new(self.actor)
            .about(&SubjectRef::new(CAR_SUBJECT, id))
            .await?)
    }
}

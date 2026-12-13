use laravel::model::update;

use crate::modules::activity::ActivityCreationService;
use crate::modules::car::data::{CarError, CarInput};
use crate::modules::car::events::CarUpdated;
use crate::modules::car::models::Car;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a car is changed. It takes the actor only to record who did it.
pub(in crate::modules::car) struct CarUpdateService;

impl CarUpdateService {
    /// The rules about the car itself, whoever acts. `update` always runs it first. None today.
    pub(in crate::modules::car) fn can_update(_car: &Car) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::car) async fn update(actor: &Actor, mut car: Car, input: CarInput) -> Result<Car, CarError> {
        if let Some(refusal) = Self::can_update(&car).refusal {
            return Err(CarError::Refused(refusal));
        }
        let mut changed = Vec::new();
        if car.name != input.name {
            changed.push("name".to_owned());
        }
        if car.make != input.make {
            changed.push("make".to_owned());
        }
        if car.model_year != input.model_year {
            changed.push("model_year".to_owned());
        }
        laravel::db::transaction(async |_| {
            update!(car { ..input }).await?;
            if !changed.is_empty() {
                ActivityCreationService::record(
                    actor,
                    &CarUpdated {
                        car_id: car.id.to_string(),
                        changed,
                    },
                )
                .await?;
            }
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(car)
    }
}

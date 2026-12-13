use crate::modules::activity::ActivityCreationService;
use crate::modules::car::data::{CarError, CarRefusalReason};
use crate::modules::car::events::CarDeleted;
use crate::modules::car::models::Car;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a car is removed, and where "may this car go?" would be checked (nothing refers to a car yet). It takes
/// the actor only to record who did it.
pub(in crate::modules::car) struct CarDeletionService;

impl CarDeletionService {
    /// The rules about the car itself, whoever acts: a car from before 1900 is protected. `delete` always runs it first, so no
    /// caller, a job included, can skip it.
    pub(in crate::modules::car) fn can_delete(car: &Car) -> ActionCheck {
        if car.model_year < 1900 {
            ActionCheck::refused(CarRefusalReason::Protected)
        } else {
            ActionCheck::allowed()
        }
    }

    pub(in crate::modules::car) async fn delete(actor: &Actor, car: Car) -> Result<(), CarError> {
        if let Some(refusal) = Self::can_delete(&car).refusal {
            return Err(CarError::Refused(refusal));
        }
        Self::remove(actor, car).await?;
        Ok(())
    }

    async fn remove(actor: &Actor, car: Car) -> laravel::Result<()> {
        laravel::db::transaction(async |_| {
            Car::query().filter(Car::id.eq(car.id)).delete().await?;
            ActivityCreationService::record(
                actor,
                &CarDeleted {
                    car_id: car.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await
    }
}

use laravel::model::create;

use crate::modules::activity::ActivityCreationService;
use crate::modules::car::data::CarInput;
use crate::modules::car::events::CarCreated;
use crate::modules::car::models::Car;
use crate::modules::identity::modules::actor::Actor;

/// The one place a car is created. It takes the actor only to record who did it.
pub(in crate::modules::car) struct CarCreationService;

impl CarCreationService {
    /// Creates a car and its activity entry in one transaction: no change without its entry, no entry without its change.
    pub(in crate::modules::car) async fn create(actor: &Actor, input: CarInput) -> laravel::Result<Car> {
        laravel::db::transaction(async |_| {
            let car = create!(Car { ..input }).await?;
            ActivityCreationService::record(
                actor,
                &CarCreated {
                    car_id: car.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(car)
        })
        .await
    }
}

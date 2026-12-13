use laravel::str::Uuid;

use crate::modules::car::models::Car;

/// Every read of cars. Functions are named after the question they answer. It does not care who asks.
pub(in crate::modules::car) struct CarQueryService;

impl CarQueryService {
    pub(in crate::modules::car) async fn all_by_name() -> laravel::Result<Vec<Car>> {
        Car::query().order_by(Car::name.asc()).get().await
    }

    pub(in crate::modules::car) async fn find(id: Uuid) -> laravel::Result<Option<Car>> {
        Car::find(id).await
    }
}

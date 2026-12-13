use laravel::axum::Json;

use crate::modules::car::data::CarRow;
use crate::modules::car::services::on_behalf::CarQueryOnBehalfService;
use crate::modules::identity::modules::actor::Actor;

pub async fn index(actor: Actor) -> laravel::Result<Json<Vec<CarRow>>> {
    Ok(Json(CarQueryOnBehalfService::new(&actor).rows().await?))
}

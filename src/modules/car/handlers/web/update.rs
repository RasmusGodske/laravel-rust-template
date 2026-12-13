use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::car::data::CarInput;
use crate::modules::car::services::on_behalf::CarUpdateOnBehalfService;
use crate::modules::identity::modules::actor::Actor;

pub async fn update(
    actor: Actor,
    Params(id): Params<Uuid>,
    Valid(input): Valid<CarInput>,
) -> laravel::Result<Redirect> {
    let car = CarUpdateOnBehalfService::new(&actor).update(id, input).await?;
    Ok(Redirect::route(super::show, car.id))
}

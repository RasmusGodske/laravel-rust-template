use laravel::prelude::*;

use crate::modules::car::data::CarInput;
use crate::modules::car::services::on_behalf::CarCreationOnBehalfService;
use crate::modules::identity::modules::actor::Actor;

pub async fn store(actor: Actor, Valid(input): Valid<CarInput>) -> laravel::Result<Redirect> {
    let car = CarCreationOnBehalfService::new(&actor).create(input).await?;
    Ok(Redirect::route(super::show, car.id))
}

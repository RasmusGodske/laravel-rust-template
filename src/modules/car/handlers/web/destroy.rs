use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::car::services::on_behalf::CarDeletionOnBehalfService;
use crate::modules::identity::modules::actor::Actor;

pub async fn destroy(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    CarDeletionOnBehalfService::new(&actor).delete(id).await?;
    Ok(Redirect::route(super::index, ()))
}

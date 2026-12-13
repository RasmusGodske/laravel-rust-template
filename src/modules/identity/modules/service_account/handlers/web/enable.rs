use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::services::on_behalf::ServiceAccountUpdateOnBehalfService;

pub async fn enable(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    ServiceAccountUpdateOnBehalfService::new(&actor).enable(id).await?;
    Ok(Redirect::route(super::index, ()))
}

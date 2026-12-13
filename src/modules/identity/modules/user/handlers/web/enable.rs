use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::on_behalf::UserUpdateOnBehalfService;

pub async fn enable(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    UserUpdateOnBehalfService::new(&actor).enable(id).await?;
    Ok(Redirect::route(super::index, ()))
}

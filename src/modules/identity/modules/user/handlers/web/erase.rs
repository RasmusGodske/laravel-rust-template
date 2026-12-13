use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::on_behalf::UserDeletionOnBehalfService;

pub async fn erase(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    UserDeletionOnBehalfService::new(&actor).erase(id).await?;
    Ok(Redirect::route(super::index, ()))
}

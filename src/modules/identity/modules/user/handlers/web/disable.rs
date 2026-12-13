use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::on_behalf::UserDeletionOnBehalfService;

pub async fn disable(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    UserDeletionOnBehalfService::new(&actor).disable(id).await?;
    Ok(Redirect::route(super::index, ()))
}

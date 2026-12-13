use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserAdminInput;
use crate::modules::identity::modules::user::services::on_behalf::UserUpdateOnBehalfService;

pub async fn set_admin(
    actor: Actor,
    Params(id): Params<Uuid>,
    Valid(input): Valid<UserAdminInput>,
) -> laravel::Result<Redirect> {
    UserUpdateOnBehalfService::new(&actor)
        .set_admin(id, input.make_admin)
        .await?;
    Ok(Redirect::route(super::index, ()))
}

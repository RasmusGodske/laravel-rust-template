use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserNewInput;
use crate::modules::identity::modules::user::services::on_behalf::UserCreationOnBehalfService;

pub async fn invite(actor: Actor, Valid(input): Valid<UserNewInput>) -> laravel::Result<Redirect> {
    UserCreationOnBehalfService::new(&actor).invite(input).await?;
    Ok(Redirect::route(super::index, ()))
}

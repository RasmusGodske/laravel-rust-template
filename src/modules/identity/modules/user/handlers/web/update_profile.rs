use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserProfileInput;
use crate::modules::identity::modules::user::services::on_behalf::UserUpdateOnBehalfService;

pub async fn update_profile(actor: Actor, Valid(input): Valid<UserProfileInput>) -> laravel::Result<Redirect> {
    UserUpdateOnBehalfService::new(&actor).update_profile(input).await?;
    Ok(Redirect::route(super::profile, ()).with("status", "Saved."))
}

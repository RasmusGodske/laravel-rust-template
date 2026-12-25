use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionUpdateOnBehalfService;

pub async fn revoke_session(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    UserSessionUpdateOnBehalfService::new(&actor).revoke_session(id).await?;
    Ok(Redirect::route(super::security_sessions, ()))
}

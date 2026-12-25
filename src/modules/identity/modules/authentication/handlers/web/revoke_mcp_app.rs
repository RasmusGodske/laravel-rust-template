use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionUpdateOnBehalfService;

pub async fn revoke_mcp_app(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    UserSessionUpdateOnBehalfService::new(&actor).revoke_mcp_app(id).await?;
    Ok(Redirect::route(super::security_apps, ()))
}

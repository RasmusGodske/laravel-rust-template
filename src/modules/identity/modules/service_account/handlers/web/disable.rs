use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::services::on_behalf::ServiceAccountDeletionOnBehalfService;

pub async fn disable(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    ServiceAccountDeletionOnBehalfService::new(&actor).disable(id).await?;
    Ok(Redirect::route(super::index, ()))
}

use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountInput;
use crate::modules::identity::modules::service_account::services::on_behalf::ServiceAccountCreationOnBehalfService;

/// Makes a service account, from the page's form.
pub async fn store(actor: Actor, Valid(input): Valid<ServiceAccountInput>) -> laravel::Result<Redirect> {
    ServiceAccountCreationOnBehalfService::new(&actor).create(input).await?;
    Ok(Redirect::route(super::index, ()))
}

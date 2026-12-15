use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::on_behalf::DeviceKeyDeletionOnBehalfService;

/// Signs one of the person's phones out.
pub async fn revoke_phone(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    DeviceKeyDeletionOnBehalfService::new(&actor).revoke(id).await?;
    Ok(Redirect::route(super::phones, ()))
}

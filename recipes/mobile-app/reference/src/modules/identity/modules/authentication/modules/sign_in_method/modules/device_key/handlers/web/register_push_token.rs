use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{DeviceKeyPushInput, DeviceKeyRow};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::on_behalf::DeviceKeyUpdateOnBehalfService;

/// Sets, or with no token clears, the push token of one of the person's phones.
pub async fn register_push_token(
    actor: Actor,
    Params(id): Params<Uuid>,
    Valid(input): Valid<DeviceKeyPushInput>,
) -> laravel::Result<Json<DeviceKeyRow>> {
    Ok(Json(
        DeviceKeyUpdateOnBehalfService::new(&actor)
            .register_push_token(id, input.token.filter(|token| !token.is_empty()))
            .await?,
    ))
}

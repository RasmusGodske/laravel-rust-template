use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{DeviceKeyIssueInput, DeviceKeyIssued};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::on_behalf::DeviceKeyCreationOnBehalfService;

/// Gives the phone a key (or replaces the key of its record) and shows it in this response only.
pub async fn issue_key(
    actor: Actor,
    Valid(input): Valid<DeviceKeyIssueInput>,
) -> laravel::Result<Json<DeviceKeyIssued>> {
    Ok(Json(DeviceKeyCreationOnBehalfService::new(&actor).issue(input).await?))
}

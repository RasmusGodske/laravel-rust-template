use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{DeviceKeyIssued, DeviceKeySignInInput, DeviceKeySignInOutcome};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::on_behalf::DeviceKeySignInCreationOnBehalfService;

/// Signs a phone in with the key it read from its secure storage, and answers with the new key.
pub async fn sign_in_with_key(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<DeviceKeySignInInput>,
) -> laravel::Result<Json<DeviceKeyIssued>> {
    let guest = Actor::anonymous();
    match DeviceKeySignInCreationOnBehalfService::new(&guest)
        .sign_in(&session, &visitor, &input.key)
        .await?
    {
        DeviceKeySignInOutcome::SignedIn(issued) => Ok(Json(issued)),
        DeviceKeySignInOutcome::Refused => Err(laravel::abort(401)),
    }
}

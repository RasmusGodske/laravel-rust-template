use laravel::axum::Json;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::PasskeyAssertionResponse;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey::services::on_behalf::PasskeySignInCreationOnBehalfService;
use crate::modules::identity::modules::authentication::{SignInNext, Visitor};

/// Signs in with the passkey the browser used. The answer says where to go, or that it did not work.
pub async fn sign_in(
    session: Session,
    visitor: Visitor,
    Json(response): Json<PasskeyAssertionResponse>,
) -> laravel::Result<Json<Value>> {
    let guest = Actor::anonymous();
    let next = PasskeySignInCreationOnBehalfService::new(&guest)
        .sign_in(&session, &visitor, &response)
        .await?;
    match next {
        SignInNext::Refused => Err(laravel::abort_with(422, "That passkey did not work.")),
        other => Ok(Json(json!({ "to": other.destination() }))),
    }
}

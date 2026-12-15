use laravel::axum::Json;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::FactorContext;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeySetupInput;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::services::on_behalf::PasskeySetupCreationOnBehalfService;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};

/// Stores the passkey the browser made, after the person verified recently.
pub async fn confirm_setup(
    actor: Actor,
    session: Session,
    visitor: Visitor,
    Json(input): Json<PasskeySetupInput>,
) -> laravel::Result<Json<Value>> {
    let current = CurrentSessionQueryService::of(&session).await?;
    let ctx = FactorContext {
        session_id: current.as_ref().map(|current| current.id),
        ip: visitor.ip,
        ..FactorContext::default()
    };
    let id = PasskeySetupCreationOnBehalfService::new(&actor)
        .confirm(current.as_ref(), &ctx, &input.name, &input.credential)
        .await?;
    Ok(Json(json!({ "id": id.to_string() })))
}

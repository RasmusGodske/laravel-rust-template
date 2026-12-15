use laravel::axum::Json;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::FactorContext;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeyAssertionResponse;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::services::on_behalf::PasskeyVerifyUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};

/// Checks the passkey the browser used; a good answer counts as a fresh verification for this session.
pub async fn confirm_verification(
    actor: Actor,
    session: Session,
    visitor: Visitor,
    Json(response): Json<PasskeyAssertionResponse>,
) -> laravel::Result<Json<Value>> {
    let current = CurrentSessionQueryService::of(&session).await?;
    let ctx = FactorContext {
        session_id: current.map(|current| current.id),
        ip: visitor.ip,
        ..FactorContext::default()
    };
    let verified = PasskeyVerifyUpdateOnBehalfService::new(&actor)
        .verify(&ctx, &response)
        .await?;
    Ok(Json(json!({ "verified": verified })))
}

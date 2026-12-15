use laravel::axum::Json;
use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::services::on_behalf::PasskeyVerifyUpdateOnBehalfService;

/// The options the browser needs to prove one of the person's passkeys (a step-up).
pub async fn begin_verification(actor: Actor) -> laravel::Result<Json<Value>> {
    Ok(Json(PasskeyVerifyUpdateOnBehalfService::new(&actor).challenge().await?))
}

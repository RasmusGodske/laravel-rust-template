use laravel::axum::Json;
use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::services::on_behalf::PasskeySetupCreationOnBehalfService;

/// The options the browser needs to make a passkey.
pub async fn begin_setup(actor: Actor) -> laravel::Result<Json<Value>> {
    Ok(Json(PasskeySetupCreationOnBehalfService::new(&actor).begin().await?))
}

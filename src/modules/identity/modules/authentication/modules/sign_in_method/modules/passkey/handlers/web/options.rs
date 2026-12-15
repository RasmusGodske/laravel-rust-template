use laravel::axum::Json;
use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey::services::on_behalf::PasskeySignInCreationOnBehalfService;

/// The options the browser's passkey prompt needs, for a sign-in with no email typed. 404 when passkeys are off.
pub async fn options() -> laravel::Result<Json<Value>> {
    let guest = Actor::anonymous();
    let options = PasskeySignInCreationOnBehalfService::new(&guest).options().await?;
    Ok(Json(options.ok_or_else(|| laravel::abort(404))?))
}

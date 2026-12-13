use laravel::axum::Json;
use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::services::on_behalf::OauthMetadataQueryOnBehalfService;

pub async fn authorization_server_metadata() -> laravel::Result<Json<Value>> {
    Ok(Json(
        OauthMetadataQueryOnBehalfService::new(&Actor::anonymous()).authorization_server()?,
    ))
}

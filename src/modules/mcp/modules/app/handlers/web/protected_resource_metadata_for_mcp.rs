use laravel::axum::Json;
use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::services::on_behalf::OauthMetadataQueryOnBehalfService;

pub async fn protected_resource_metadata_for_mcp() -> Json<Value> {
    Json(OauthMetadataQueryOnBehalfService::new(&Actor::anonymous()).protected_resource())
}

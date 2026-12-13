use laravel::axum::Json;
use laravel::axum::http::StatusCode;
use serde_json::{Value, json};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::RegistrationRequest;
use crate::modules::mcp::modules::app::services::on_behalf::OauthClientCreationOnBehalfService;

/// Dynamic client registration for public clients.
pub async fn register(Json(request): Json<RegistrationRequest>) -> laravel::Result<(StatusCode, Json<Value>)> {
    let guest = Actor::anonymous();
    match OauthClientCreationOnBehalfService::new(&guest)
        .register(&request.client_name, &request.redirect_uris)
        .await?
    {
        Some(client) => Ok((
            StatusCode::CREATED,
            Json(json!({
                "client_id": client.id,
                "client_name": client.name,
                "redirect_uris": request.redirect_uris,
                "token_endpoint_auth_method": "none",
                "grant_types": ["authorization_code", "refresh_token"],
                "response_types": ["code"],
            })),
        )),
        None => Ok((
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "invalid_client_metadata" })),
        )),
    }
}

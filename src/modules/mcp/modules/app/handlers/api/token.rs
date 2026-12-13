use laravel::axum::Json;
use laravel::axum::http::StatusCode;
use serde_json::{Value, json};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::{OauthTokenOutcome, TokenRequest};
use crate::modules::mcp::modules::app::services::on_behalf::OauthTokenCreationOnBehalfService;

/// The token endpoint: a code with its PKCE verifier, or a refresh token.
pub async fn token(
    laravel::axum::Form(request): laravel::axum::Form<TokenRequest>,
) -> laravel::Result<(StatusCode, Json<Value>)> {
    let outcome = OauthTokenCreationOnBehalfService::new(&Actor::anonymous())
        .issue(&request)
        .await?;
    Ok(match outcome {
        OauthTokenOutcome::Tokens(tokens) => (StatusCode::OK, Json(serde_json::to_value(tokens)?)),
        OauthTokenOutcome::Refused => (StatusCode::BAD_REQUEST, Json(json!({ "error": "invalid_grant" }))),
        OauthTokenOutcome::UnsupportedGrant => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "unsupported_grant_type" })),
        ),
    })
}

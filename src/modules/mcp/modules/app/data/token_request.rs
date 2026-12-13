use laravel::str::Uuid;
use serde::Deserialize;

#[derive(Deserialize)]
pub struct TokenRequest {
    pub(in crate::modules::mcp::modules::app) grant_type: String,
    pub(in crate::modules::mcp::modules::app) client_id: Uuid,
    pub(in crate::modules::mcp::modules::app) code: Option<String>,
    pub(in crate::modules::mcp::modules::app) code_verifier: Option<String>,
    pub(in crate::modules::mcp::modules::app) redirect_uri: Option<String>,
    pub(in crate::modules::mcp::modules::app) refresh_token: Option<String>,
}

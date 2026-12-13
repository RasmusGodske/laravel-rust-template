use laravel::str::Uuid;
use serde::Deserialize;

#[derive(Deserialize)]
pub struct AuthorizeQuery {
    pub(in crate::modules::mcp::modules::app) client_id: Uuid,
    pub(in crate::modules::mcp::modules::app) redirect_uri: String,
    pub(in crate::modules::mcp::modules::app) response_type: String,
    pub(in crate::modules::mcp::modules::app) code_challenge: String,
    pub(in crate::modules::mcp::modules::app) code_challenge_method: String,
    pub(in crate::modules::mcp::modules::app) state: Option<String>,
}

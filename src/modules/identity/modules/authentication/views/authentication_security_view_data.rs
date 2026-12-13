use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::api_token::ApiTokenRow;
use crate::modules::identity::modules::authentication::data::AuthenticationSessionRow;
use crate::modules::mcp::modules::app::McpAppRow;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// Personal security: sessions and API tokens.
#[derive(Page)]
#[page("identity/authentication/Security")]
pub struct AuthenticationSecurityViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub sessions: Vec<AuthenticationSessionRow>,
    pub tokens: Vec<ApiTokenRow>,
    /// MCP clients the person connected through the browser.
    pub mcp_apps: Vec<McpAppRow>,
    /// The secret of the token just made. Shown once, and never again.
    pub new_secret: Option<String>,
}

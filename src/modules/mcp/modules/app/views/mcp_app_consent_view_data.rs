use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page where a signed-in person approves or refuses an MCP client.
#[derive(Page)]
#[page("mcp/app/Consent")]
pub struct McpAppConsentViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub client_name: String,
    /// What the client asked with, carried through the form so the decision can be checked against it.
    pub client_id: String,
    pub redirect_uri: String,
    pub state: Option<String>,
    pub code_challenge: String,
}

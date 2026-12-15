use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::api_token::ApiTokenRow;
use crate::modules::identity::modules::authentication::data::AuthenticationSessionRow;
use crate::modules::identity::modules::authentication::modules::factor::{FactorActivityRow, FactorRow};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::mcp::modules::app::McpAppRow;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// Sign-in and security: how the person signs in, their factors, where they are signed in, and their tokens.
#[derive(Page)]
#[page("identity/authentication/Security")]
pub struct AuthenticationSecurityViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub sessions: Vec<AuthenticationSessionRow>,
    pub tokens: Vec<ApiTokenRow>,
    /// MCP clients the person connected through the browser.
    pub mcp_apps: Vec<McpAppRow>,
    /// The sign-in methods switched on in this app.
    pub sign_in_methods: Vec<String>,
    /// The factors the person set up, not retired.
    pub factors: Vec<FactorRow>,
    /// The latest uses, failures and changes of their factors.
    pub factor_activity: Vec<FactorActivityRow>,
    /// Whether they verified it is them recently enough to add or remove a factor: refuses with "Verify it's you first." when not.
    pub change_factors_check: ActionCheck,
    /// The secret of a link they opened to verify: the page asks them to confirm it.
    pub link_token: Option<String>,
    /// The secret of the token just made. Shown once, and never again.
    pub new_secret: Option<String>,
}

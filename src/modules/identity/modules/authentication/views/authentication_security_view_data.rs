use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::api_token::ApiTokenRow;
use crate::modules::identity::modules::authentication::data::{
    AuthenticationSecurityLimits, AuthenticationSecurityMethod, AuthenticationSessionRow,
};
use crate::modules::identity::modules::authentication::modules::factor::{FactorActivityRow, FactorRow};
use crate::modules::mcp::modules::app::McpAppRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// Sign-in and security: how the person signs in, their factors, where they are signed in, and their tokens.
#[derive(Page)]
#[page("identity/authentication/Security")]
pub struct AuthenticationSecurityViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    /// Which part of the page this is: empty for the page of cards, else `factors`, `sessions`, `tokens` or `apps`.
    pub section: String,
    /// What the forms of these pages accept: the page checks against these numbers and holds no copy.
    pub limits: AuthenticationSecurityLimits,
    /// The address the person's emails go to: the dialogs that send a code say where it went.
    pub email: String,
    pub sessions: Vec<AuthenticationSessionRow>,
    pub tokens: Vec<ApiTokenRow>,
    /// MCP clients the person connected through the browser.
    pub mcp_apps: Vec<McpAppRow>,
    /// The sign-in methods switched on in this app.
    pub sign_in_methods: Vec<AuthenticationSecurityMethod>,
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

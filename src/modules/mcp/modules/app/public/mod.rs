//! What other modules may use: the authenticator of an MCP app's token, the on-behalf services, the data types, and the
//! handlers the routes tree mounts.

pub use crate::modules::mcp::modules::app::data::{
    AuthorizeQuery, DecisionInput, McpAppError, McpAppRefusalReason, McpAppRow, RegistrationRequest, TokenRequest,
};
pub use crate::modules::mcp::modules::app::services::on_behalf::{
    McpAppQueryOnBehalfService, McpAppUpdateOnBehalfService,
};
pub use crate::modules::mcp::modules::app::services::{McpAppAuthenticationService, OauthAddressQueryService};
pub use crate::modules::mcp::modules::app::views::McpAppConsentViewData;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::mcp::modules::app::role_handlers::{api, web};
}

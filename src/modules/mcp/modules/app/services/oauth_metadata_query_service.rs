use crate::modules::mcp::modules::app::role_handlers::web::authorize;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use serde_json::{Value, json};

/// The resource this server protects: the MCP endpoint.
const MCP_PATH: &str = "/api/mcp";

/// What this server says about itself to a client that discovers it.
pub(in crate::modules::mcp::modules::app) struct OauthMetadataQueryService;

impl OauthMetadataQueryService {
    pub(in crate::modules::mcp::modules::app) fn protected_resource() -> Value {
        let base = Self::base();
        json!({
            "resource": format!("{base}{MCP_PATH}"),
            "authorization_servers": [base],
            "bearer_methods_supported": ["header"],
        })
    }

    pub(in crate::modules::mcp::modules::app) fn authorization_server() -> laravel::Result<Value> {
        let base = Self::base();
        let authorize = RoutePathQueryService::of(authorize, ())?;
        Ok(json!({
            "issuer": base,
            "authorization_endpoint": format!("{base}{authorize}"),
            "token_endpoint": format!("{base}/api/oauth/token"),
            "registration_endpoint": format!("{base}/api/oauth/register"),
            "response_types_supported": ["code"],
            "grant_types_supported": ["authorization_code", "refresh_token"],
            "code_challenge_methods_supported": ["S256"],
            "token_endpoint_auth_methods_supported": ["none"],
        }))
    }

    /// The address the app is served on, without a trailing slash.
    fn base() -> String {
        laravel::config().app.url.trim_end_matches('/').to_owned()
    }
}

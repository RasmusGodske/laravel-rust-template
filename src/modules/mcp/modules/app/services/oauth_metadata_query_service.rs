use crate::modules::mcp::modules::app::role_handlers::web::authorize;
use crate::modules::mcp::modules::app::services::OauthAddressQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use serde_json::{Value, json};

/// The resource this server protects: the MCP endpoint.
const MCP_PATH: &str = "/api/mcp";

/// What this server says about itself to a client that discovers it.
pub(in crate::modules::mcp::modules::app) struct OauthMetadataQueryService;

impl OauthMetadataQueryService {
    pub(in crate::modules::mcp::modules::app) fn protected_resource() -> Value {
        let machines = OauthAddressQueryService::machines();
        json!({
            "resource": format!("{machines}{MCP_PATH}"),
            "authorization_servers": [machines],
            "bearer_methods_supported": ["header"],
        })
    }

    pub(in crate::modules::mcp::modules::app) fn authorization_server() -> laravel::Result<Value> {
        // The page that asks a person to allow an app is the people's; everything an app itself calls is at the machine address.
        let people = OauthAddressQueryService::people();
        let machines = OauthAddressQueryService::machines();
        let authorize = RoutePathQueryService::of(authorize, ())?;
        Ok(json!({
            "issuer": machines,
            "authorization_endpoint": format!("{people}{authorize}"),
            "token_endpoint": format!("{machines}/api/oauth/token"),
            "registration_endpoint": format!("{machines}/api/oauth/register"),
            "response_types_supported": ["code"],
            "grant_types_supported": ["authorization_code", "refresh_token"],
            "code_challenge_methods_supported": ["S256"],
            "token_endpoint_auth_methods_supported": ["none"],
        }))
    }
}

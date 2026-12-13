//! The token sources of identity: an API token, then a connected MCP app's. A request that carries a token is judged by the
//! token alone: a bad token is not rescued by a cookie.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::ApiTokenAuthenticationService;
use crate::modules::mcp::modules::app::McpAppAuthenticationService;

pub struct BearerActorResolutionService;

impl BearerActorResolutionService {
    pub async fn resolve(secret: Option<&str>) -> laravel::Result<Option<Actor>> {
        let Some(secret) = secret else {
            return Ok(None);
        };
        match ApiTokenAuthenticationService::authenticate(secret).await? {
            Some(actor) => Ok(Some(actor)),
            None => McpAppAuthenticationService::authenticate(secret).await,
        }
    }
}

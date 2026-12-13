use laravel_mcp::Request;

use crate::modules::identity::modules::actor::Actor;

/// Who is calling an MCP tool: an MCP app acting for a person, or a service account's token. The MCP junction resolved it
/// once (`resolve_bearer_actor`); the tool is handed it from the request and calls the module's on-behalf service with it,
/// so access is checked and logged as for any entry point.
pub struct McpActorResolutionService;

impl McpActorResolutionService {
    pub async fn actor_for(request: &Request) -> laravel::Result<Actor> {
        let parts = request.http().ok_or_else(|| laravel::abort(401))?;
        parts
            .extensions
            .get::<Actor>()
            .copied()
            .ok_or_else(|| laravel::abort(401))
    }
}

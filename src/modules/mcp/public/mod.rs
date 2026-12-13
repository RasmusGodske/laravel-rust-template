//! What other modules may use: who is calling an MCP tool (`McpActorResolutionService::actor_for`), and the middleware of the MCP space.

pub use crate::modules::mcp::middleware::announce_resource_metadata;
pub use crate::modules::mcp::services::McpActorResolutionService;

//! The MCP barrel: the MCP space, with its own rate limit and a live MCP app or service account token.

use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::resolve_bearer_actor;

mod server;

pub fn routes(route: &mut Router) {
    route
        .middleware(Throttle::per_minute(300).bucket("mcp"))
        .group(|route| {
            let mut mcp = laravel_mcp::Mcp::default();
            mcp.web("/mcp", server::AppServer).middleware(resolve_bearer_actor);
            for server in mcp.web_servers() {
                server.register(route);
            }
        });
}

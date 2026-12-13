//! Where a signed-in person approves an MCP client.

use laravel::prelude::*;

use crate::modules::mcp::modules::app::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/oauth/authorize", web::authorize);
    route.post("/oauth/authorize", web::decide);
}

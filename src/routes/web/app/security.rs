//! Security: sign out, sessions, API tokens and connected MCP apps.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.post("/sign-out", web::sign_out);
    route.get("/settings/security", web::security);
    route.post("/settings/security/sessions/{id}/revoke", web::revoke_session);
    route.post("/settings/security/tokens", web::create_token);
    route.post("/settings/security/tokens/{id}/revoke", web::revoke_token);
    route.post("/settings/security/mcp-apps/{id}/revoke", web::revoke_mcp_app);
}

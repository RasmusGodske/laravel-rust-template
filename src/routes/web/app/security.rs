//! Security: sign out, sessions, API tokens and connected MCP apps.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::public::handlers::web as oidc;
use crate::modules::identity::modules::authentication::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.post("/sign-out", web::sign_out);
    route.get("/settings/security", web::security);
    route.get("/settings/security/factors", web::security_factors);
    route.get("/settings/security/sessions", web::security_sessions);
    route.get("/settings/security/tokens", web::security_tokens);
    route.get("/settings/security/apps", web::security_apps);
    route.post("/settings/security/sessions/{id}/revoke", web::revoke_session);
    route.post("/settings/security/tokens/create", web::create_token);
    route.post("/settings/security/tokens/{id}/revoke", web::revoke_token);
    route.post("/settings/security/mcp-apps/{id}/revoke", web::revoke_mcp_app);
    // A signed-in person connects a company login to their account.
    route.post("/settings/security/oidc/{provider}/link", oidc::link);
}

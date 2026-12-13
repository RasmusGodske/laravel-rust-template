//! The OAuth endpoints non-browser clients call: public and stateless (no session, no CSRF).

use laravel::prelude::*;

use crate::modules::mcp::modules::app::public::handlers::api;

pub fn routes(route: &mut Router) {
    route.post("/oauth/register", api::register);
    route.post("/oauth/token", api::token);
}

//! Public content at the root: the front door, and the OAuth discovery documents, which anyone may read.

use laravel::prelude::*;

use crate::modules::mcp::modules::app::public::handlers::web;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

pub fn routes(route: &mut Router) {
    route.get("/", async || Redirect::to(WebArea::App.path()));
    route.get(
        "/.well-known/oauth-protected-resource",
        web::protected_resource_metadata,
    );
    route.get(
        "/.well-known/oauth-protected-resource/api/mcp",
        web::protected_resource_metadata_for_mcp,
    );
    route.get(
        "/.well-known/oauth-authorization-server",
        web::authorization_server_metadata,
    );
}

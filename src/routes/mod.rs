//! Every route there is, in one tree. Each folder is one kind of entry and its `mod.rs` is the barrel: it sets the group,
//! the prefix and the middleware once. Beside it, one file per domain lists that domain's routes and points at handlers in
//! the modules' `public::handlers::<kind>`. A route in `web/` only points at `handlers::web`, `api/` at `handlers::api`,
//! `webhooks/` at `handlers::webhooks`, `mcp/` at `handlers::mcp`. The phone's pages are web pages: `web/mobile/`.

use laravel::inertia;
use laravel::prelude::*;

use crate::modules::support::modules::runtime::modules::app_version::add_app_version;
use crate::modules::support::modules::runtime::modules::secure_defaults::add_security_headers;
use crate::modules::support::modules::runtime::modules::translation::set_translation_language;
use crate::modules::web_shell::HandleInertiaRequests;

pub mod api;
pub mod mcp;
pub mod web;
pub mod webhooks;

/// The routes with a session and CSRF protection.
pub fn web(route: &mut Router) {
    web::routes(route);
}

/// The stateless routes (the framework prefixes them with `/api`): the public API, webhooks and the MCP server.
pub fn api(route: &mut Router) {
    api::routes(route);
    webhooks::routes(route);
    mcp::routes(route);
}

/// The middleware of every request, attached here and nowhere else: modules define middleware, only the routes tree applies it.
pub fn middleware(middleware: &mut laravel::http::MiddlewareConfig, config: &laravel::config::Config) {
    // Behind a proxy that ends https (a workspace's address, a load balancer), the scheme and host the person used arrive in `X-Forwarded-*`; without
    // them the app answers with `http://` addresses a browser on the https page refuses. `TRUSTED_PROXIES` names the proxies to believe (`*` or networks).
    let proxies = config.section::<crate::config::ProxiesConfig>().trusted_proxies.clone();
    if !proxies.trim().is_empty() {
        let _ = middleware.try_trust_proxies(proxies.split(',').map(str::trim));
    }
    middleware.append(add_security_headers);
    middleware.append(add_app_version);
    middleware.append(set_translation_language);
    middleware.web(|web| {
        web.append(inertia::middleware(HandleInertiaRequests));
    });
}

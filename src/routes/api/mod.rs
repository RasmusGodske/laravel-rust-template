//! The public API barrel: routes for clients that are not browsers, with no session and no CSRF. The OAuth endpoints are open and
//! rate limited; the versioned API under `/v1` is for a token, which the junction resolves once into the actor.

use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::resolve_bearer_actor;

mod cars;
mod oauth;
mod version;

pub fn routes(route: &mut Router) {
    route
        .middleware(Throttle::per_minute(60).bucket("public_api"))
        .group(oauth::routes);

    route
        .middleware(Throttle::per_minute(60).bucket("public_api"))
        .group(version::routes);

    route
        .prefix("/v1")
        .middleware(Throttle::per_minute(60).bucket("api"))
        .middleware(resolve_bearer_actor)
        .group(|route| {
            route.prefix("/cars").group(cars::routes);
        });
}

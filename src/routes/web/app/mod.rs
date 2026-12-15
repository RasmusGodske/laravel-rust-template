//! `/app`: the signed-in space, one file per area.

use laravel::prelude::*;

use crate::modules::car::public::handlers::web as cars_web;

mod authenticator_code;
mod cars;
mod factors;
mod mcp_authorization;
mod passkey;
mod profile;
mod security;

pub fn routes(route: &mut Router) {
    route.prefix("/cars").group(cars::routes);
    route.group(profile::routes);
    route.group(security::routes);
    route.group(authenticator_code::routes);
    route.group(factors::routes);
    route.group(passkey::routes);
    route.group(mcp_authorization::routes);
    route.get("/", async || Redirect::route(cars_web::index, ()));
}

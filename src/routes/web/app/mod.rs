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
mod service_accounts;
mod settings;
mod sign_in_oidc;
mod sign_in_settings;
mod users;

pub fn routes(route: &mut Router) {
    route.prefix("/cars").group(cars::routes);
    // Who may open the settings is the settings module's authorization service's call; the route is as the others of the app.
    route.prefix("/settings").group(settings::routes);
    // The administration lives in the app, under Settings: the people and the machines. Who may open them is each page's on-behalf service's call.
    route.prefix("/settings/sign-in").group(sign_in_settings::routes);
    route.prefix("/settings/sign-in/oidc").group(sign_in_oidc::routes);
    route.prefix("/settings/users").group(users::routes);
    route
        .prefix("/settings/service-accounts")
        .group(service_accounts::routes);
    route.group(profile::routes);
    route.group(security::routes);
    route.group(authenticator_code::routes);
    route.group(factors::routes);
    route.group(passkey::routes);
    route.group(mcp_authorization::routes);
    route.get("/", async || Redirect::route(cars_web::index, ()));
}

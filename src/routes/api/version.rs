//! Which build is running: public and stateless, like the OAuth endpoints.

use laravel::prelude::*;

use crate::modules::support::modules::runtime::modules::app_version::public::handlers::api;

pub fn routes(route: &mut Router) {
    route.get("/version", api::version);
}

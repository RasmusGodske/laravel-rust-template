//! `/mobile/app`: the signed-in part of the phone's pages, one file per area.

use laravel::prelude::*;

use crate::modules::car::public::handlers::web as cars_web;

mod cars;
mod security;

pub fn routes(route: &mut Router) {
    route.prefix("/cars").group(cars::routes);
    route.group(security::routes);
    route.get("/", async || Redirect::route(cars_web::mobile_index, ()));
}

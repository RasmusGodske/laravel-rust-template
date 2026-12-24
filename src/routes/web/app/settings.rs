//! Settings: the page of cards (mounted under `/settings`), for administrators.

use laravel::prelude::*;

use crate::modules::settings::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/", web::index);
}

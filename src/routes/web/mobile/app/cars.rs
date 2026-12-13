//! Cars on the phone (mounted under `/cars`).

use laravel::prelude::*;

use crate::modules::car::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/", web::mobile_index);
}

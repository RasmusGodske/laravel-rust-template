//! Cars (mounted under `/cars`).

use laravel::prelude::*;

use crate::modules::car::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/", web::index);
    route.get("/create", web::create);
    route.post("/", web::store);
    route.get("/{car}", web::show);
    route.get("/{car}/edit", web::edit);
    route.put("/{car}", web::update);
    route.delete("/{car}", web::destroy);
}

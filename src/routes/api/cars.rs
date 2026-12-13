//! The cars for a client with a token (mounted under `/cars`).

use laravel::prelude::*;

use crate::modules::car::public::handlers::api;

pub fn routes(route: &mut Router) {
    route.get("/", api::index);
}

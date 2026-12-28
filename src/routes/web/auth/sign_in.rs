//! The sign-in and sign-up pages, which every method shares.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web as sign_in_method;

pub fn routes(route: &mut Router) {
    route.get("/sign-in", sign_in_method::sign_in_page);
    route.post("/sign-in/next", sign_in_method::sign_in_next);
    route.get("/sign-up", sign_in_method::sign_up_page);
    route.post("/sign-up", sign_in_method::sign_up);
}

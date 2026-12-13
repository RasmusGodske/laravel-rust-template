//! Signing in with a link sent by mail.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::public::handlers::web as magic_link;

pub fn routes(route: &mut Router) {
    route.post("/sign-in/magic-link", magic_link::request);
    route.get("/sign-in/magic-link/{token}", magic_link::confirm_page);
    route.post("/sign-in/magic-link/{token}", magic_link::consume);
}

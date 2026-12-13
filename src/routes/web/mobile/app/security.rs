//! Signing out from the phone.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.post("/sign-out", web::mobile_sign_out);
}

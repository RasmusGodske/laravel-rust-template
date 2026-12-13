//! Signing in with a password, and resetting it.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::public::handlers::web as password;

pub fn routes(route: &mut Router) {
    route.post("/sign-in/password", password::sign_in);
    route.post("/forgot-password", password::forgot);
    route.get("/reset-password/{token}", password::reset_page);
    route.post("/reset-password/{token}", password::reset);
}

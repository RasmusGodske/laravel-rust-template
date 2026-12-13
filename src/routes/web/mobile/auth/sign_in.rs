//! The phone's sign-in page, and signing in with a password.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::public::handlers::web as password;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web as sign_in_method;

pub fn routes(route: &mut Router) {
    route.get("/sign-in", sign_in_method::mobile_sign_in_page);
    route.post("/sign-in/password", password::mobile_sign_in);
}

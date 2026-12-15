//! Signing in with a passkey.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey::public::handlers::web as passkey;

pub fn routes(route: &mut Router) {
    route.post("/sign-in/passkey/options", passkey::options);
    route.post("/sign-in/passkey", passkey::sign_in);
}

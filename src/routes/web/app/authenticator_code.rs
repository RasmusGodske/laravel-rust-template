//! Adding an authenticator app, from the Sign-in and security page.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::public::handlers::web as authenticator_code;

pub fn routes(route: &mut Router) {
    route.post(
        "/settings/security/factors/authenticator-code",
        authenticator_code::begin_setup,
    );
    route.post(
        "/settings/security/factors/authenticator-code/confirm",
        authenticator_code::confirm_setup,
    );
}

//! Setting up and proving a passkey, from the Sign-in and security page.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::public::handlers::web as passkey;

pub fn routes(route: &mut Router) {
    route.post("/settings/security/factors/passkey/options", passkey::begin_setup);
    route.post("/settings/security/factors/passkey", passkey::confirm_setup);
    route.post(
        "/settings/security/factors/passkey/verify/options",
        passkey::begin_verification,
    );
    route.post(
        "/settings/security/factors/passkey/verify",
        passkey::confirm_verification,
    );
}

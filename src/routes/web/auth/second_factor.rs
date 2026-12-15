//! The second-factor step of signing in.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::public::handlers::web as second_factor;

pub fn routes(route: &mut Router) {
    route.get("/second-factor", second_factor::second_factor_page);
    route.post("/second-factor/challenge", second_factor::second_factor_challenge);
    route.post("/second-factor/verify", second_factor::second_factor_verify);
    route.post(
        "/second-factor/passkey/options",
        second_factor::second_factor_passkey_options,
    );
    route.post("/second-factor/passkey", second_factor::second_factor_passkey_complete);
    route.post("/second-factor/setup", second_factor::second_factor_setup);
    route.post(
        "/second-factor/setup/confirm",
        second_factor::second_factor_setup_confirm,
    );
}

//! Setting up factors from the sign-in and security page: email codes and email links.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::public::handlers::web as email_code;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::public::handlers::web as email_link;

pub fn routes(route: &mut Router) {
    route.post("/settings/security/factors/email-code", email_code::begin_setup);
    route.post(
        "/settings/security/factors/email-code/confirm",
        email_code::confirm_setup,
    );
    route.post("/settings/security/factors/email-link", email_link::set_up);
}

//! `/auth`: everything for guests, one file per sign-in method.

use laravel::prelude::*;

mod magic_link;
mod oidc;
mod passkey;
mod password;
mod sign_in;

pub fn routes(route: &mut Router) {
    route.group(sign_in::routes);
    route.group(password::routes);
    route.group(magic_link::routes);
    route.group(oidc::routes);
    route.group(passkey::routes);
}

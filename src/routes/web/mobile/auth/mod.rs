//! `/mobile/auth`: signing in from the phone.

use laravel::prelude::*;

mod sign_in;

pub fn routes(route: &mut Router) {
    route.group(sign_in::routes);
}

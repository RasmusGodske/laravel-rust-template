//! The second-factor step of signing in.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::public::handlers::web as second_factor;

pub fn routes(route: &mut Router) {
    route.get("/second-factor", second_factor::second_factor_page);
}

//! Personal settings: the signed-in person's own name and email.

use laravel::prelude::*;

use crate::modules::identity::modules::user::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/settings/profile", web::profile);
    route.put("/settings/profile", web::update_profile);
}

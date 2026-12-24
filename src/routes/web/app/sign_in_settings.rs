//! The sign-in settings (mounted under `/settings/sign-in`): how people sign in, for administrators.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_setting::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/", web::show);
    route.put("/", web::update);
}

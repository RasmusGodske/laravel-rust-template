//! Users, a person's two-factor page and what an actor did (mounted under `/settings/users`, admins only).

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::factor::public::handlers::web as factor;
use crate::modules::identity::modules::user::public::handlers::web as users;

pub fn routes(route: &mut Router) {
    route.get("/", users::index);
    route.get("/create", users::create);
    route.post("/", users::invite);
    route.put("/{id}/admin", users::set_admin);
    route.post("/{id}/disable", users::disable);
    route.post("/{id}/enable", users::enable);
    route.post("/{id}/erase", users::erase);
    route.get("/{id}/factors", factor::person_factors_page);
    route.post("/{id}/factors/reset", factor::reset_person_factors);
    route.get("/{id}/activity", users::activity);
}

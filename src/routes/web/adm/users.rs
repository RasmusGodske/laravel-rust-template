//! Users, and what an actor did.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::factor::public::handlers::web as factor;
use crate::modules::identity::modules::user::public::handlers::web as users;

pub fn routes(route: &mut Router) {
    route.get("/users", users::index);
    route.get("/users/create", users::create);
    route.post("/users", users::invite);
    route.put("/users/{id}/admin", users::set_admin);
    route.post("/users/{id}/disable", users::disable);
    route.post("/users/{id}/enable", users::enable);
    route.post("/users/{id}/erase", users::erase);
    route.get("/users/{id}/factors", factor::person_factors_page);
    route.post("/users/{id}/factors/reset", factor::reset_person_factors);
    route.get("/actors/{id}/activity", users::activity);
}

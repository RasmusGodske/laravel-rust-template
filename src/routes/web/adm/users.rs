//! Users, and what an actor did.

use laravel::prelude::*;

use crate::modules::identity::modules::user::public::handlers::web as users;

pub fn routes(route: &mut Router) {
    route.get("/users", users::index);
    route.post("/users", users::invite);
    route.put("/users/{id}/admin", users::set_admin);
    route.post("/users/{id}/disable", users::disable);
    route.post("/users/{id}/enable", users::enable);
    route.post("/users/{id}/erase", users::erase);
    route.get("/actors/{id}/activity", users::activity);
}

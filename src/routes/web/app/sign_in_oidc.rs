//! The OpenID Connect providers (mounted under `/settings/sign-in/oidc`): the list, adding one, and each provider's own page, for administrators.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::public::handlers::web as oidc;

pub fn routes(route: &mut Router) {
    route.get("/", oidc::index);
    route.put("/", oidc::update_settings);
    route.get("/create", oidc::create);
    route.post("/", oidc::store);
    route.get("/{provider}", oidc::show);
    route.put("/{provider}", oidc::update);
    route.delete("/{provider}", oidc::destroy);
}

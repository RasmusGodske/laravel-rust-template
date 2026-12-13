//! Signing in with an OIDC provider.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::public::handlers::web as oidc;

pub fn routes(route: &mut Router) {
    route.get("/sign-in/oidc/{provider}", oidc::redirect);
    route.get("/sign-in/oidc/{provider}/callback", oidc::callback);
}

//! The local dev tools: the mail inbox and the fake OIDC provider. They answer only where the app runs locally.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::public::handlers::web as oidc;
use crate::modules::support::modules::runtime::modules::outbound_mail::public::handlers::web as mail;

pub fn routes(route: &mut Router) {
    route.get("/inbox", mail::inbox);
    route.get("/oidc", oidc::fake_choose);
    route.post("/oidc", oidc::fake_sign_in_as);
}

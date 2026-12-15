//! The person's phones: the list, and signing one out.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::public::handlers::web as device_key;

pub fn routes(route: &mut Router) {
    route.get("/settings/phones", device_key::phones);
    route.post("/settings/phones/{id}/revoke", device_key::revoke_phone);
}

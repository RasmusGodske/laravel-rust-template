//! The phone's key and push token, for the signed-in person.

use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::public::handlers::web as device_key;

pub fn routes(route: &mut Router) {
    route.post("/device-key", device_key::issue_key);
    route.put("/device-key/{id}/push", device_key::register_push_token);
}

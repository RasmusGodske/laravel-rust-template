//! The webhooks barrel: routes other systems call (rate limit, then a signature check). A project fills it in; one file per
//! sender beside this one, pointing at `handlers::webhooks` in the modules.

use laravel::prelude::*;

pub fn routes(route: &mut Router) {
    let _ = route;
}

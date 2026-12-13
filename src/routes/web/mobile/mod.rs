//! `/mobile`: the phone's pages, which are web pages. It has two segments, each one access level: `/mobile/auth` is public
//! and rate limited, `/mobile/app` needs a signed-in person. The mobile shell is attached to the whole area in the web barrel.

use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::require_signed_in_on_mobile;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

mod app;
mod auth;

pub fn routes(route: &mut Router) {
    route
        .prefix(WebArea::MobileAuth.segment())
        .middleware(Throttle::per_minute(120).bucket("public"))
        .group(auth::routes);

    route
        .prefix(WebArea::MobileApp.segment())
        .middleware(require_signed_in_on_mobile)
        .group(app::routes);
}

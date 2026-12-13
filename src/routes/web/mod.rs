//! The web barrel: the browser's routes, with a session and CSRF protection. Every prefix of the URL tree, and what
//! protects it, is set here or in the barrel of its folder, once. The tree is described in `docs/paths.md`.
//!
//! | Area | Prefix | Stack | Where |
//! | --- | --- | --- | --- |
//! | public content | `/` | rate limit, public shell | `public.rs` |
//! | signing in | `/auth` | rate limit, public shell | `auth/` |
//! | local tools | `/dev` | rate limit, public shell | `dev.rs` |
//! | the app | `/app` | signed in, app shell | `app/` |
//! | administration | `/adm` | signed in, admin, admin shell | `adm/` |
//! | the phone | `/mobile` | mobile shell, then its own two segments | `mobile/` |

use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::require_signed_in;
use crate::modules::identity::modules::user::require_admin;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;
use crate::modules::web_shell::modules::admin::in_admin_shell;
use crate::modules::web_shell::modules::app::in_app_shell;
use crate::modules::web_shell::modules::mobile::in_mobile_shell;
use crate::modules::web_shell::modules::public::in_public_shell;

mod adm;
mod app;
mod auth;
mod dev;
mod mobile;
mod public;

pub fn routes(route: &mut Router) {
    route
        .middleware(Throttle::per_minute(120).bucket("public"))
        .middleware(in_public_shell)
        .group(|route| {
            route.group(public::routes);
            route.prefix(WebArea::Auth.segment()).group(auth::routes);
            route.prefix(WebArea::Dev.segment()).group(dev::routes);
        });

    route
        .prefix(WebArea::App.segment())
        .middleware(require_signed_in)
        .middleware(in_app_shell)
        .group(app::routes);

    route
        .prefix(WebArea::Admin.segment())
        .middleware(require_signed_in)
        .middleware(require_admin)
        .middleware(in_admin_shell)
        .group(adm::routes);

    route
        .prefix(WebArea::Mobile.segment())
        .middleware(in_mobile_shell)
        .group(mobile::routes);

    route.fallback(async || laravel::abort(404));
}

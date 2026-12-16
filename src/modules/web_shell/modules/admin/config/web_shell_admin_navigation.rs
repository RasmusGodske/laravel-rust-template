//! Every entry of the admin shell's navigation, in one place. A check fails on a navigation entry declared anywhere else.

use crate::modules::identity::modules::service_account::public::handlers::web as service_accounts;
use crate::modules::identity::modules::user::public::handlers::web as users;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::WebShellNavEntry;

pub(in crate::modules::web_shell::modules::admin) struct WebShellAdminNavigation;

impl WebShellAdminNavigation {
    pub(in crate::modules::web_shell::modules::admin) fn entries() -> laravel::Result<Vec<WebShellNavEntry>> {
        Ok(vec![
            WebShellNavEntry::new(
                &TranslationQueryService::text_now("web-shell-admin-web-shell-admin-navigation-users", &[]),
                RoutePathQueryService::of(users::index, ())?,
                "users",
            ),
            WebShellNavEntry::new(
                &TranslationQueryService::text_now("web-shell-admin-web-shell-admin-navigation-service-accounts", &[]),
                RoutePathQueryService::of(service_accounts::index, ())?,
                "bot",
            ),
        ])
    }
}

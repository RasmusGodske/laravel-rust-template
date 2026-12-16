//! Every entry of the app shell's navigation, in one place. A check fails on a navigation entry declared anywhere else.

use crate::modules::car::public::handlers::web as cars;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::WebShellNavEntry;

pub(in crate::modules::web_shell::modules::app) struct WebShellAppNavigation;

impl WebShellAppNavigation {
    pub(in crate::modules::web_shell::modules::app) fn entries() -> laravel::Result<Vec<WebShellNavEntry>> {
        Ok(vec![WebShellNavEntry::new(
            &TranslationQueryService::text_now("web-shell-app-web-shell-app-navigation-cars", &[]),
            RoutePathQueryService::of(cars::index, ())?,
            "car",
        )])
    }
}

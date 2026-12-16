//! Every tab of the mobile shell, in one place. A check fails on a navigation entry declared anywhere else.

use crate::modules::car::public::handlers::web as cars;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::WebShellNavEntry;

pub(in crate::modules::web_shell::modules::mobile) struct WebShellMobileNavigation;

impl WebShellMobileNavigation {
    pub(in crate::modules::web_shell::modules::mobile) fn tabs() -> laravel::Result<Vec<WebShellNavEntry>> {
        Ok(vec![WebShellNavEntry::new(
            &TranslationQueryService::text_now("web-shell-mobile-web-shell-mobile-navigation-cars", &[]),
            RoutePathQueryService::of(cars::mobile_index, ())?,
            "car",
        )])
    }
}

//! Every entry of the app shell's navigation, in one place. A check fails on a navigation entry declared anywhere else.

use crate::modules::car::public::handlers::web as cars;
use crate::modules::settings::public::handlers::web as settings;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::WebShellNavEntry;

pub(in crate::modules::web_shell::modules::app) struct WebShellAppNavigation;

impl WebShellAppNavigation {
    /// `shows_settings`: whether this person may open the settings (the settings module says), so the entry is only for them.
    pub(in crate::modules::web_shell::modules::app) fn entries(
        shows_settings: bool,
    ) -> laravel::Result<Vec<WebShellNavEntry>> {
        let mut entries = vec![WebShellNavEntry::new(
            &TranslationQueryService::text_now("web-shell-app-web-shell-app-navigation-cars", &[]),
            RoutePathQueryService::of(cars::index, ())?,
            "car",
        )];
        if shows_settings {
            entries.push(WebShellNavEntry::new(
                &TranslationQueryService::text_now("web-shell-app-web-shell-app-navigation-settings", &[]),
                RoutePathQueryService::of(settings::index, ())?,
                "settings",
            ));
        }
        Ok(entries)
    }
}

use crate::modules::settings::role_handlers::web::index;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The first step of the trail of every page reached from the settings page: "Settings", linking to it. The word and the address are the settings
/// module's, so a page of another module that hangs under Settings asks here and says neither.
pub struct SettingsBreadcrumbQueryService;

impl SettingsBreadcrumbQueryService {
    #[must_use]
    pub fn crumb() -> Breadcrumb {
        Breadcrumb::link(
            &TranslationQueryService::text_now("settings-index-settings", &[]),
            &RoutePathQueryService::of(index, ()).unwrap_or_else(|_| "/app/settings".to_owned()),
        )
    }
}

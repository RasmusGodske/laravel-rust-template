pub mod on_behalf;
mod settings_authorization_service;
mod settings_breadcrumb_query_service;
mod settings_card_query_service;

pub(in crate::modules::settings) use settings_authorization_service::SettingsAuthorizationService;
pub use settings_breadcrumb_query_service::SettingsBreadcrumbQueryService;
pub(in crate::modules::settings) use settings_card_query_service::SettingsCardQueryService;

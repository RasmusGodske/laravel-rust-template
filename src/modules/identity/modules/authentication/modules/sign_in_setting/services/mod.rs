pub mod on_behalf;
mod sign_in_setting_authorization_service;
mod sign_in_setting_breadcrumb_query_service;
mod sign_in_setting_declaration_service;
mod sign_in_setting_notice_service;
mod sign_in_setting_query_service;
mod sign_in_setting_settings_card_service;
mod sign_in_setting_update_service;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) use sign_in_setting_authorization_service::SignInSettingAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) use sign_in_setting_declaration_service::SignInSettingDeclarationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) use sign_in_setting_update_service::SignInSettingUpdateService;
pub use sign_in_setting_breadcrumb_query_service::SignInSettingBreadcrumbQueryService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) use sign_in_setting_notice_service::SignInSettingNoticeService;
pub use sign_in_setting_query_service::SignInSettingQueryService;

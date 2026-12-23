//! What other modules may use: the card they register, and the handlers the routes tree mounts.

pub use crate::modules::settings::data::{
    SettingsAccessFuture, SettingsAccessHook, SettingsCard, SettingsCardFuture, SettingsCardHook, SettingsError,
    SettingsRefusalReason,
};
pub use crate::modules::settings::services::SettingsBreadcrumbQueryService;
pub use crate::modules::settings::services::on_behalf::SettingsQueryOnBehalfService;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::settings::role_handlers::web;
}

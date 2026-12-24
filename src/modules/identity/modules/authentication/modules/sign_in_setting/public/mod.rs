//! What other modules may use: how people sign in as it is now, the settings' data, and the handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingMethod, SignInSettingMethodHook, SignInSettingMethodPage,
    SignInSettingRefusalReason, SignInSettingRow, SignInSettingStateFuture, SignInSettings, SignInSettingsInput,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::on_behalf::{
    SignInSettingQueryOnBehalfService, SignInSettingUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::{
    SignInSettingBreadcrumbQueryService, SignInSettingQueryService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_setting::role_handlers::web;
}

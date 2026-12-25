//! What other modules may use: declare a setting (`AppSettingDeclaration`), read it (`AppSettingQueryService`), show and save it for an actor (the
//! on-behalf services), and the provider that reads the deployment's environment at start. Where a value is kept, how a secret is encrypted and how the
//! deployment sets it stay inside.

pub use crate::modules::app_setting::data::{
    AppSetting, AppSettingDeclaration, AppSettingError, AppSettingRefusalReason, AppSettingRow, AppSettingSource,
};
pub use crate::modules::app_setting::services::on_behalf::{
    AppSettingQueryOnBehalfService, AppSettingUpdateOnBehalfService,
};
pub use crate::modules::app_setting::services::{AppSettingEnvironmentProviderService, AppSettingQueryService};

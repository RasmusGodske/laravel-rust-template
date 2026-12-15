//! What other modules may use: how a column registers itself and the key check at boot. The status and the re-encryption are used by this
//! module's commands and by its tests, so they exist outside the module only where the test helpers do (the `dev-tools` feature).

pub use crate::modules::support::modules::runtime::modules::protected_data::data::{
    ProtectedColumn, ProtectedColumnFuture, ProtectedColumnStatus,
};
pub use crate::modules::support::modules::runtime::modules::protected_data::services::ProtectedKeyProviderService;

#[cfg(feature = "dev-tools")]
pub use crate::modules::support::modules::runtime::modules::protected_data::services::{
    ProtectedDataQueryService, ProtectedDataUpdateService,
};

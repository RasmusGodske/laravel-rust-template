//! What other modules may use: the version, the global middleware, the start-up provider and the endpoint's handler.

pub use crate::modules::support::modules::runtime::modules::app_version::data::AppVersion;
pub use crate::modules::support::modules::runtime::modules::app_version::middleware::add_app_version;
pub use crate::modules::support::modules::runtime::modules::app_version::services::AppVersionProviderService;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::support::modules::runtime::modules::app_version::role_handlers::api;
}

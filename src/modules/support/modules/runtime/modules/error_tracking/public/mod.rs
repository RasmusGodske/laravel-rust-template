//! What other modules may use: the reporter `src/app.rs` registers. The rest is built on by this module's own tests and
//! exists only where the test helpers do (the `dev-tools` feature); the release image carries none of it.

pub use crate::modules::support::modules::runtime::modules::error_tracking::services::ErrorTrackingService;

#[cfg(feature = "dev-tools")]
pub use crate::modules::support::modules::runtime::modules::error_tracking::data::{
    ErrorDsn, ErrorReport, ErrorReportInput, ErrorReportTags, KnownError,
};
#[cfg(feature = "dev-tools")]
pub use crate::modules::support::modules::runtime::modules::error_tracking::services::{
    ErrorReportCreationService, KnownErrorQueryService,
};

//! What other modules may use: the reporter `src/app.rs` registers, and the pieces the tests build on.

pub use crate::modules::support::modules::runtime::modules::error_tracking::config::ErrorTrackingConfig;
pub use crate::modules::support::modules::runtime::modules::error_tracking::data::{
    ErrorDsn, ErrorReport, ErrorReportInput, ErrorReportTags, KnownError,
};
pub use crate::modules::support::modules::runtime::modules::error_tracking::services::{
    ErrorReportCreationService, ErrorReportDeliveryService, ErrorTrackingService, KnownErrorQueryService,
    MonitorCheckInService,
};

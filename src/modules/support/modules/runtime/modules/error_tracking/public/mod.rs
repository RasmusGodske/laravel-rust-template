//! What other modules may use: the reporter `src/app.rs` registers and the check-in; the rest is published only for the tests of this module.

pub use crate::modules::support::modules::runtime::modules::error_tracking::data::{
    ErrorDsn, ErrorReport, ErrorReportInput, ErrorReportTags, KnownError,
};
pub use crate::modules::support::modules::runtime::modules::error_tracking::services::{
    ErrorReportCreationService, ErrorTrackingService, KnownErrorQueryService, MonitorCheckInService,
};

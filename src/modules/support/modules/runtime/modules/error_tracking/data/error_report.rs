use serde::Serialize;

use super::ErrorReportTags;

/// The one thing sent to the tracker. It is built field by field from `ErrorReportInput`; nothing is passed through.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct ErrorReport {
    pub event_id: String,
    pub timestamp: String,
    pub level: &'static str,
    pub platform: &'static str,
    pub message: String,
    pub release: String,
    pub environment: String,
    pub tags: ErrorReportTags,
}

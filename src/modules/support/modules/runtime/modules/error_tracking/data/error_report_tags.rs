use serde::Serialize;

/// What a person looking at the report can filter by.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct ErrorReportTags {
    pub status: String,
    pub actor_id: String,
    pub location: String,
}

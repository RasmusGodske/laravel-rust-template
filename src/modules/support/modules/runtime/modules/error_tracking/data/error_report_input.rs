use std::collections::BTreeMap;

/// What the reporter knows of a failure, before anything is chosen for sending.
#[derive(Clone, Debug, Default)]
pub struct ErrorReportInput {
    pub status: u16,
    /// The error's message and its causes, outermost first.
    pub messages: Vec<String>,
    /// Where in the code it was raised (`src/...:line`).
    pub location: Option<String>,
    /// The context of the work at hand: only `actor_id` is read from it.
    pub context: BTreeMap<String, String>,
}

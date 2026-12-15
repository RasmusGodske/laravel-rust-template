use serde::{Deserialize, Serialize};

/// What the activity log keeps of a reset: who, by whom (none for the server command) and how many factors were retired.
#[derive(Debug, Serialize, Deserialize)]
pub(in crate::modules::identity::modules::authentication::modules::factor) struct FactorsResetPayload {
    pub user_id: String,
    pub by_user_id: Option<String>,
    pub retired: usize,
}

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct RetainedPayload {
    pub changed_count: u64,
}

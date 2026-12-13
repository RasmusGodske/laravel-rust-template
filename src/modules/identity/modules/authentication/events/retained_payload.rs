use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct RetainedPayload {
    pub blanked: u64,
}

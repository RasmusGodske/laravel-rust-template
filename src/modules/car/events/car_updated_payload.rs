use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, PartialEq, Eq)]
pub struct CarUpdatedPayload {
    pub car_id: String,
    /// The names of the fields that changed, never their values.
    pub changed: Vec<String>,
}

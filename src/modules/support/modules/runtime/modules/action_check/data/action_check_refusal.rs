use serde::Serialize;
use ts_rs::TS;

/// Why an action is refused: a stable key for code and tests, and a message for people.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, TS)]
pub struct ActionCheckRefusal {
    pub reason_key: String,
    pub message: String,
}

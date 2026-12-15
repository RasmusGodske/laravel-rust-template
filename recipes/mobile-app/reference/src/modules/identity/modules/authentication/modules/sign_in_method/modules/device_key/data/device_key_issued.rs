use serde::Serialize;
use ts_rs::TS;

use super::DeviceKeyRow;

/// A phone with its key as it was just made: the only time this key can be read.
#[derive(Clone, Debug, Serialize, TS)]
pub struct DeviceKeyIssued {
    pub device: DeviceKeyRow,
    pub key: String,
    /// A sign-in step is waiting (the project asks for a second factor): the page the phone opens to finish. Nothing otherwise.
    pub next: Option<String>,
}

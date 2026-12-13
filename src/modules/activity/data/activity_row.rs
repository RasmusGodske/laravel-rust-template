use serde::Serialize;
use serde::de::DeserializeOwned;
use ts_rs::TS;

use crate::modules::activity::models::ActivityEntry;

/// One entry, as a reader sees it.
#[derive(Clone, Debug, Serialize, TS)]
pub struct ActivityRow {
    pub id: String,
    pub event_key: String,
    pub description: String,
    pub principal_kind: String,
    pub principal_id: Option<String>,
    pub performer_kind: String,
    pub performer_id: Option<String>,
    pub subject_type: String,
    pub subject_id: String,
    pub at: String,
    #[serde(skip)]
    #[ts(skip)]
    payload: String,
}

impl ActivityRow {
    pub(in crate::modules::activity) fn from_model(entry: &ActivityEntry) -> Self {
        Self {
            id: entry.id.to_string(),
            event_key: entry.event_key.clone(),
            description: entry.description.clone(),
            principal_kind: entry.principal_kind.clone(),
            principal_id: entry.principal_id.map(|id| id.to_string()),
            performer_kind: entry.performer_kind.clone(),
            performer_id: entry.performer_id.clone(),
            subject_type: entry.subject_type.clone(),
            subject_id: entry.subject_id.clone(),
            at: entry.created_at.to_string(),
            payload: entry.payload.clone(),
        }
    }

    /// The payload, read back into the typed payload of the module that declared the event.
    pub fn payload_as<P: DeserializeOwned>(&self) -> Result<P, serde_json::Error> {
        serde_json::from_str(&self.payload)
    }
}

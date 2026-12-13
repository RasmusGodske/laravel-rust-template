/// The payload of an event that only says which entity it is about.
#[derive(Debug, serde::Serialize, serde::Deserialize, PartialEq, Eq)]
pub struct ActivityIdPayload {
    pub id: String,
}

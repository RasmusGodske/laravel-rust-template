use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "activity_entries")]
pub struct ActivityEntry {
    pub id: Uuid,
    pub principal_kind: String,
    pub principal_id: Option<Uuid>,
    pub performer_kind: String,
    pub performer_id: Option<String>,
    pub event_key: String,
    pub subject_type: String,
    pub subject_id: String,
    pub description: String,
    pub payload: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

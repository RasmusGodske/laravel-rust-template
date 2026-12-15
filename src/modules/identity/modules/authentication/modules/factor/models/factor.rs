use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// One way a person proves it is them, as they set it up. Retired, never deleted, so the history stays. Each kind keeps its own
/// details in its own table pointing at this row.
#[model(table = "factors")]
pub struct Factor {
    pub id: Uuid,
    pub user_id: Uuid,
    pub kind: String,
    pub name: String,
    pub last_used_at: Option<Timestamp>,
    pub retired_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

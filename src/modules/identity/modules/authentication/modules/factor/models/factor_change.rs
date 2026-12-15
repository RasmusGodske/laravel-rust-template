use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// What happened to a person's set of factors: added, renamed, retired, reset by an admin and by whom.
#[model(table = "factor_changes")]
pub struct FactorChange {
    pub id: Uuid,
    pub user_id: Uuid,
    pub factor_id: Option<Uuid>,
    pub kind: String,
    pub change: String,
    pub changed_by_user_id: Option<Uuid>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

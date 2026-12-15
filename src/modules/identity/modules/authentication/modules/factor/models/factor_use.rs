use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// Every use of a factor and every failed attempt, whatever its kind. This is the record code asks ("verified in the last five
/// minutes?", "too many failures?"); the activity log only gets a copy for showing.
#[model(table = "factor_uses")]
pub struct FactorUse {
    pub id: Uuid,
    pub user_id: Uuid,
    pub factor_id: Option<Uuid>,
    pub kind: String,
    pub outcome: String,
    pub sign_in_attempt_id: Option<Uuid>,
    pub user_session_id: Option<Uuid>,
    pub ip_address: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

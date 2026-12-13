use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// The sign-in log: who tried which method, and how it went. It points at users by id and never copies a name or an email.
#[model(table = "sign_in_log")]
pub struct SignInLogEntry {
    pub id: Uuid,
    pub user_id: Option<Uuid>,
    pub method: String,
    pub outcome: String,
    pub ip_address: Option<String>,
    pub user_agent: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

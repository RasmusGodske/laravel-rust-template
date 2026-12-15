use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// One row per signed-in device. Private to the module: others see sessions only through the door and the revoking service.
#[model(table = "user_sessions")]
pub struct UserSession {
    pub id: Uuid,
    pub user_id: Uuid,
    pub method: String,
    /// What the sign-in proved: the method, then each step that added a factor, separated by commas.
    pub proven: String,
    /// How many factors the sign-in proved: a step-up asks for a fresh verification unless two were.
    pub factors_proven: i32,
    pub ip_address: Option<String>,
    pub user_agent: Option<String>,
    pub last_seen_at: Timestamp,
    pub revoked_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

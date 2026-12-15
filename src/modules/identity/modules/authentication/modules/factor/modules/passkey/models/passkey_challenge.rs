use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// The one-time random challenge of a ceremony. Used once, expires in minutes.
#[model(table = "passkey_challenges")]
pub struct PasskeyChallenge {
    pub id: Uuid,
    pub user_id: Option<Uuid>,
    pub purpose: String,
    pub challenge: String,
    pub expires_at: Timestamp,
    pub used_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

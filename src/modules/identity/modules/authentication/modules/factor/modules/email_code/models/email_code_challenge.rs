use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// A code sent by email: stored only as a hash, tried a few times, used once.
#[model(table = "email_code_challenges")]
pub struct EmailCodeChallenge {
    pub id: Uuid,
    pub user_id: Uuid,
    /// `setup` (proving the inbox before the factor exists) or `verify` (using the factor).
    pub purpose: String,
    pub code_hash: String,
    pub wrong_tries: i32,
    pub expires_at: Timestamp,
    pub used_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// A method proved who someone is; this row waits for the steps that apply. It grants no access: only a finished attempt becomes a session.
#[model(table = "sign_in_attempts")]
pub struct SignInAttempt {
    pub id: Uuid,
    pub user_id: Uuid,
    pub method: String,
    /// How many factors the method itself proved: one, or two for a passkey that checked the person was there.
    pub factors_proven: i32,
    /// The steps already done, by key, separated by commas.
    pub completed_steps: String,
    pub ip_address: Option<String>,
    pub user_agent: Option<String>,
    pub expires_at: Timestamp,
    pub completed_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

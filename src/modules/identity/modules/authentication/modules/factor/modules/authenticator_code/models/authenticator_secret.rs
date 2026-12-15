use laravel::crypt::Encrypted;
use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// The shared secret of an authenticator app, encrypted: it is read back to check a code, so a hash would not do.
#[model(table = "authenticator_secrets")]
pub struct AuthenticatorSecret {
    pub id: Uuid,
    pub user_id: Uuid,
    /// Set when the person confirmed with a first valid code and the factor was made.
    pub factor_id: Option<Uuid>,
    #[serde(skip)]
    pub secret_encrypted: Encrypted<String>,
    /// The time step of the last code accepted: a code for this step or an earlier one is a replay.
    pub last_used_step: Option<i64>,
    pub confirmed: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

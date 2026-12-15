use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// The public half of a passkey: what the server needs to check a signature. The private key never leaves the person's device.
#[model(table = "passkey_credentials")]
pub struct PasskeyCredential {
    pub id: Uuid,
    pub factor_id: Uuid,
    /// The authenticator's credential id, base64url.
    pub credential_id: String,
    /// The public key as an uncompressed SEC1 point, base64url.
    pub public_key: String,
    pub sign_count: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

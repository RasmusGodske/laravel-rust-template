use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// One phone a person signs in on. It holds the hash of the phone's key, never the key.
#[model(table = "device_key_sign_ins")]
pub struct DeviceKeySignIn {
    pub id: Uuid,
    pub user_id: Uuid,
    pub label: String,
    pub platform: String,
    pub key_hash: String,
    pub previous_key_hash: Option<String>,
    pub push_token: Option<String>,
    pub expires_at: Timestamp,
    pub revoked_at: Option<Timestamp>,
    pub last_used_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

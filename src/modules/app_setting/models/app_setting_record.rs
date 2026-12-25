use laravel::crypt::Encrypted;
use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// What an administrator saved for one setting. A secret's value is in `secret_value_encrypted`, encrypted with the application's key; any other value is
/// in `value`.
#[model(table = "app_settings")]
pub struct AppSettingRecord {
    pub id: Uuid,
    pub name: String,
    pub value: String,
    #[serde(skip)]
    pub secret_value_encrypted: Encrypted<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

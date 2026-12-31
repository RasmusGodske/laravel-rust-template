use laravel::crypt::Encrypted;
use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// What a provider gave to ask again later whether a person may still sign in: one per person and provider, encrypted.
#[model(table = "oidc_refresh_tokens")]
pub struct OidcRefreshToken {
    pub id: Uuid,
    pub user_id: Uuid,
    pub provider: String,
    pub subject: String,
    #[serde(skip)]
    pub refresh_token_encrypted: Encrypted<String>,
    /// When the provider last said the person may still sign in (or when the token was given).
    pub checked_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

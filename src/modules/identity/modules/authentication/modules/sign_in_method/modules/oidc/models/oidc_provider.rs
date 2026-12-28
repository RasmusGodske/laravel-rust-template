use laravel::crypt::Encrypted;
use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// A provider an administrator added: its key, its label, where it is, the client this service is there (the secret encrypted with the application's key,
/// never shown) and what it says of groups. A provider the deployment sets is not a row: it lives in the environment only.
#[model(table = "oidc_providers")]
pub struct OidcProvider {
    pub id: Uuid,
    pub key: String,
    pub label: String,
    pub issuer: String,
    pub client_id: String,
    #[serde(skip)]
    pub client_secret_encrypted: Encrypted<String>,
    pub groups_claim: String,
    pub admin_group: String,
    /// The email domains this provider owns, comma separated and lowercase: an address on one is sent straight to this provider. Empty: none.
    pub email_domains: String,
    /// Whether the provider is in use: only an active provider has a button on the sign-in page.
    pub active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

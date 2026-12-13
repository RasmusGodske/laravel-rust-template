use laravel::str;
use sha2::{Digest, Sha256};

/// A token's secret: made once, shown once, and stored only as its hash.
pub(in crate::modules::identity::modules::api_token) struct ApiTokenSecret;

impl ApiTokenSecret {
    pub(in crate::modules::identity::modules::api_token) fn generate() -> String {
        format!("tok_{}", str::random(48))
    }

    /// What the database holds in place of the secret.
    pub(in crate::modules::identity::modules::api_token) fn hash_of(secret: &str) -> String {
        hex::encode(Sha256::digest(secret.as_bytes()))
    }
}

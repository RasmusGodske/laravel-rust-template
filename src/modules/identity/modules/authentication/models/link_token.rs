use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// A single-use, short-lived link (magic sign-in and password reset). Only the hash of its secret is stored.
#[model(table = "link_tokens")]
pub struct LinkToken {
    pub id: Uuid,
    pub user_id: Uuid,
    pub purpose: String,
    pub token_hash: String,
    pub expires_at: Timestamp,
    pub used_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

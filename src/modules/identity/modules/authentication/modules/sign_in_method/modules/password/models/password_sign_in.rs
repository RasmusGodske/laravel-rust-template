use laravel::hash::PasswordHash;
use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "password_sign_ins")]
pub struct PasswordSignIn {
    pub id: Uuid,
    pub user_id: Uuid,
    #[serde(skip)]
    pub password_hash: PasswordHash,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

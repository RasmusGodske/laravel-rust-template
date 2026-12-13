use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "oidc_sign_ins")]
pub struct OidcSignIn {
    pub id: Uuid,
    pub user_id: Uuid,
    pub provider: String,
    pub subject: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

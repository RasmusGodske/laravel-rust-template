use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "magic_link_sign_ins")]
pub struct MagicLinkSignIn {
    pub id: Uuid,
    pub user_id: Uuid,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

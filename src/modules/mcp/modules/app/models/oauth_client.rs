use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "oauth_clients")]
pub struct OauthClient {
    pub id: Uuid,
    pub name: String,
    pub redirect_uris: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

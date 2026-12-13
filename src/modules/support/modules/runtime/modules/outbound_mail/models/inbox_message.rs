use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "dev_inbox")]
pub struct InboxMessage {
    pub id: Uuid,
    pub recipient: String,
    pub subject: String,
    pub body: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

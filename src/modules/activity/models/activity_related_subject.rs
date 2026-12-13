use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model(table = "activity_related_subjects")]
pub struct ActivityRelatedSubject {
    pub id: Uuid,
    pub entry_id: Uuid,
    pub subject_type: String,
    pub subject_id: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

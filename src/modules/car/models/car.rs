use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model]
pub struct Car {
    pub id: Uuid,
    pub name: String,
    pub make: String,
    pub model_year: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

/// Where the re-encryption of one column got to, so it can be stopped and resumed.
#[model(table = "protected_data_rotations")]
pub struct ProtectedDataRotation {
    pub id: Uuid,
    pub column_name: String,
    /// The id after which the next batch starts; empty at the start of a pass.
    pub position: Option<String>,
    pub finished_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

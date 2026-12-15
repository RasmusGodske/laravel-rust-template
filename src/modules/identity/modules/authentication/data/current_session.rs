use laravel::str::Uuid;
use laravel::time::Timestamp;

/// What a step-up check needs to know of the session a request holds.
#[derive(Clone, Debug)]
pub struct CurrentSession {
    pub id: Uuid,
    pub signed_in_at: Timestamp,
    /// How many factors the sign-in proved.
    pub factors_proven: i32,
}

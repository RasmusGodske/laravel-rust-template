use laravel::str::Uuid;

/// What a sign-in step may know about the attempt it is asked about.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SignInAttemptInfo {
    pub id: Uuid,
    pub user_id: Uuid,
    /// The sign-in method that proved who they are, by name (`password`, `passkey`, ...).
    pub method: String,
    /// How many factors have been proven so far: the method's own, plus any step's.
    pub factors_proven: i32,
}

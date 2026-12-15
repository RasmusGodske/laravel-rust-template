use laravel::str::Uuid;

/// Where a factor is being proven, so its use is written down against the right sign-in or session.
#[derive(Clone, Debug, Default)]
pub struct FactorContext {
    /// The sign-in the factor is the second step of, when the person is not signed in yet.
    pub attempt_id: Option<Uuid>,
    /// The session the factor is proven in, when the person is signed in (a step-up).
    pub session_id: Option<Uuid>,
    pub ip: Option<String>,
}

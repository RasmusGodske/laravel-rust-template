use laravel::str::Uuid;

#[derive(Debug, PartialEq, Eq)]
pub enum RegistrationOutcome {
    Created(Uuid),
    /// Sign-up is closed, the email is taken, or the actor may not.
    Refused,
}

use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an action on factors did not happen.
#[derive(Debug)]
pub enum FactorError {
    /// The action was refused: who may do it is the authorization service's say. Answers 403.
    Refused(ActionCheckRefusal),
    NotFound,
    /// The values are not acceptable (a wrong code, a name too long).
    Invalid,
    Framework(laravel::Error),
}

impl From<laravel::Error> for FactorError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<FactorError> for laravel::Error {
    fn from(error: FactorError) -> Self {
        match error {
            FactorError::Refused(refusal) => laravel::abort_with(403, refusal.message),
            FactorError::NotFound => laravel::abort(404),
            FactorError::Invalid => laravel::abort(422),
            FactorError::Framework(error) => error,
        }
    }
}

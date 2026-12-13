use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why a user action did not happen.
#[derive(Debug)]
pub enum UserError {
    NotFound,
    /// Authorization or a business rule refused the action.
    Refused(ActionCheckRefusal),
    /// The request could not be carried out (an email already taken, no invitation hook).
    Rejected,
    Framework(laravel::Error),
}

impl From<laravel::Error> for UserError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

/// A web handler answers a refusal with the status it deserves.
impl From<UserError> for laravel::Error {
    fn from(error: UserError) -> Self {
        match error {
            UserError::Refused(_) => laravel::abort(403),
            UserError::NotFound => laravel::abort(404),
            UserError::Rejected => laravel::abort(422),
            UserError::Framework(error) => error,
        }
    }
}

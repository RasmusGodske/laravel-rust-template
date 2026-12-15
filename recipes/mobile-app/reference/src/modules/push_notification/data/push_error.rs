use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why a send did not happen.
#[derive(Debug)]
pub enum PushError {
    /// Authorization refused the action.
    Refused(ActionCheckRefusal),
    /// The message's url is not a path on this site.
    BadUrl,
    Framework(laravel::Error),
}

impl From<laravel::Error> for PushError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<PushError> for laravel::Error {
    fn from(error: PushError) -> Self {
        match error {
            PushError::Refused(_) => laravel::abort(403),
            PushError::BadUrl => laravel::abort(422),
            PushError::Framework(error) => error,
        }
    }
}

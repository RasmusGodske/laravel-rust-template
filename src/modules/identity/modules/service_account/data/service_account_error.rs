use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why a service account action did not happen.
#[derive(Debug)]
pub enum ServiceAccountError {
    NotFound,
    /// Authorization or a business rule refused the action.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for ServiceAccountError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

/// A web handler answers a refusal with the status it deserves.
impl From<ServiceAccountError> for laravel::Error {
    fn from(error: ServiceAccountError) -> Self {
        match error {
            ServiceAccountError::Refused(_) => laravel::abort(403),
            ServiceAccountError::NotFound => laravel::abort(404),
            ServiceAccountError::Framework(error) => error,
        }
    }
}

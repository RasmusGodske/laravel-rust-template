use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an API token action did not happen.
#[derive(Debug)]
pub enum ApiTokenError {
    NotFound,
    /// Authorization or a business rule refused the action.
    Refused(ActionCheckRefusal),
    /// The requested lifetime is not between one day and a year.
    BadLifetime,
    Framework(laravel::Error),
}

impl From<laravel::Error> for ApiTokenError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

/// A web handler answers a refusal with the status it deserves.
impl From<ApiTokenError> for laravel::Error {
    fn from(error: ApiTokenError) -> Self {
        match error {
            ApiTokenError::Refused(_) => laravel::abort(403),
            ApiTokenError::NotFound => laravel::abort(404),
            ApiTokenError::BadLifetime => laravel::abort(422),
            ApiTokenError::Framework(error) => error,
        }
    }
}

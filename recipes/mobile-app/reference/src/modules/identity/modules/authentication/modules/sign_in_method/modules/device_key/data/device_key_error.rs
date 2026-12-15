use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an action on a phone's key did not happen.
#[derive(Debug)]
pub enum DeviceKeyError {
    NotFound,
    /// Authorization refused the action.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for DeviceKeyError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

/// A web handler answers a refusal with the status it deserves.
impl From<DeviceKeyError> for laravel::Error {
    fn from(error: DeviceKeyError) -> Self {
        match error {
            DeviceKeyError::Refused(_) => laravel::abort(403),
            DeviceKeyError::NotFound => laravel::abort(404),
            DeviceKeyError::Framework(error) => error,
        }
    }
}

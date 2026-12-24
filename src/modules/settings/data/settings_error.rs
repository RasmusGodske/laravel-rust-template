use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why the settings page was not given.
#[derive(Debug)]
pub enum SettingsError {
    /// Authorization refused it.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for SettingsError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

/// A web handler answers a refusal with the status it deserves.
impl From<SettingsError> for laravel::Error {
    fn from(error: SettingsError) -> Self {
        match error {
            SettingsError::Refused(_) => laravel::abort(403),
            SettingsError::Framework(error) => error,
        }
    }
}

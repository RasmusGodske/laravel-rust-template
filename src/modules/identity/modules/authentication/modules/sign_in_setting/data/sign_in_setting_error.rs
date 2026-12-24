use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an action on the sign-in settings did not happen.
#[derive(Debug)]
pub enum SignInSettingError {
    /// Authorization refused it.
    Refused(ActionCheckRefusal),
    /// A value is not one the setting may have: the setting's name and a message for the page.
    Invalid {
        key: &'static str,
        message: String,
    },
    Framework(laravel::Error),
}

impl From<laravel::Error> for SignInSettingError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<SignInSettingError> for laravel::Error {
    fn from(error: SignInSettingError) -> Self {
        match error {
            SignInSettingError::Refused(_) => laravel::abort(403),
            SignInSettingError::Invalid { message, .. } => laravel::Error::msg(message),
            SignInSettingError::Framework(error) => error,
        }
    }
}

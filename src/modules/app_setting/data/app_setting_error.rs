use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an action on a setting did not happen.
#[derive(Debug)]
pub enum AppSettingError {
    /// Authorization refused it.
    Refused(ActionCheckRefusal),
    /// No module declared a setting by that name.
    NotDeclared(String),
    /// The value breaks the setting's rule: the setting's name and the translation key of what is wrong.
    Invalid {
        name: &'static str,
        text_key: &'static str,
    },
    Framework(laravel::Error),
}

impl From<laravel::Error> for AppSettingError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<AppSettingError> for laravel::Error {
    fn from(error: AppSettingError) -> Self {
        match error {
            AppSettingError::Refused(_) => laravel::abort(403),
            AppSettingError::NotDeclared(name) => laravel::Error::msg(format!("no setting is declared as {name}")),
            AppSettingError::Invalid { name, .. } => {
                laravel::Error::msg(format!("the value of {name} is not one it may have"))
            }
            AppSettingError::Framework(error) => error,
        }
    }
}

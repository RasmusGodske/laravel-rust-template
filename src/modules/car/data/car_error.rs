use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why a car action did not happen.
#[derive(Debug)]
pub enum CarError {
    NotFound,
    /// A business rule of the action refused it.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for CarError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<CarError> for laravel::Error {
    fn from(error: CarError) -> Self {
        match error {
            CarError::NotFound => laravel::Error::msg("not found"),
            CarError::Refused(_) => laravel::Error::msg("forbidden"),
            CarError::Framework(error) => error,
        }
    }
}

impl CarError {
    /// What an MCP tool answers: the refusal or the missing car as a tool error, anything else as a failure.
    pub(in crate::modules::car) fn into_tool_reply(self) -> laravel::Result<laravel_mcp::Reply> {
        match self {
            Self::NotFound => Ok(laravel_mcp::Response::error("There is no such car.").into()),
            Self::Refused(refusal) => Ok(laravel_mcp::Response::error(refusal.message).into()),
            Self::Framework(error) => Err(error),
        }
    }
}

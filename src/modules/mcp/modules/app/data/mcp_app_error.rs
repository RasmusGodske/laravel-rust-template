use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an MCP app action did not happen.
#[derive(Debug)]
pub enum McpAppError {
    /// The action was refused: who may do it is the authorization service's say.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for McpAppError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

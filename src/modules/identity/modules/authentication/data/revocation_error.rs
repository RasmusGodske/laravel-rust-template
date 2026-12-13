use crate::modules::identity::modules::api_token::ApiTokenError;
use crate::modules::identity::modules::authentication::data::AuthenticationRefusalReason;
use crate::modules::mcp::modules::app::McpAppError;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why a revocation did not happen.
#[derive(Debug)]
pub enum RevocationError {
    /// The revocation was refused: who may do it is the authorization service's say. Answers 403.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for RevocationError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<ApiTokenError> for RevocationError {
    fn from(error: ApiTokenError) -> Self {
        match error {
            ApiTokenError::Framework(error) => Self::Framework(error),
            _ => Self::Refused(AuthenticationRefusalReason::NotAllowed.refusal()),
        }
    }
}

impl From<McpAppError> for RevocationError {
    fn from(error: McpAppError) -> Self {
        match error {
            McpAppError::Refused(refusal) => Self::Refused(refusal),
            McpAppError::Framework(error) => Self::Framework(error),
        }
    }
}

impl From<RevocationError> for laravel::Error {
    fn from(error: RevocationError) -> Self {
        match error {
            RevocationError::Refused(refusal) => laravel::abort_with(403, refusal.message),
            RevocationError::Framework(error) => error,
        }
    }
}

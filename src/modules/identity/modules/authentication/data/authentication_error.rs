use crate::modules::identity::modules::api_token::ApiTokenError;
use crate::modules::mcp::modules::app::McpAppError;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why an authentication page or action did not happen.
#[derive(Debug)]
pub enum AuthenticationError {
    /// The action was refused: who may do it is the authorization service's say. Answers 403.
    Refused(ActionCheckRefusal),
    NotFound,
    /// The request was understood but its values are not acceptable.
    Invalid,
    Framework(laravel::Error),
}

impl From<laravel::Error> for AuthenticationError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<AuthenticationError> for laravel::Error {
    fn from(error: AuthenticationError) -> Self {
        match error {
            AuthenticationError::Refused(refusal) => laravel::abort_with(403, refusal.message),
            AuthenticationError::NotFound => laravel::abort(404),
            AuthenticationError::Invalid => laravel::abort(422),
            AuthenticationError::Framework(error) => error,
        }
    }
}

impl From<ApiTokenError> for AuthenticationError {
    fn from(error: ApiTokenError) -> Self {
        match error {
            ApiTokenError::Refused(refusal) => Self::Refused(refusal),
            ApiTokenError::NotFound => Self::NotFound,
            ApiTokenError::BadLifetime => Self::Invalid,
            ApiTokenError::Framework(error) => Self::Framework(error),
        }
    }
}

impl From<McpAppError> for AuthenticationError {
    fn from(error: McpAppError) -> Self {
        match error {
            McpAppError::Refused(refusal) => Self::Refused(refusal),
            McpAppError::Framework(error) => Self::Framework(error),
        }
    }
}

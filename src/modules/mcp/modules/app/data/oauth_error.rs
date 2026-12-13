use crate::modules::support::modules::runtime::modules::action_check::ActionCheckRefusal;

/// Why a step of the browser side of the OAuth flow did not happen. A request that is wrong is refused, never redirected.
#[derive(Debug)]
pub(in crate::modules::mcp::modules::app) enum OauthError {
    BadRequest,
    /// The action was refused: who may do it is the authorization service's say. Answers 403.
    Refused(ActionCheckRefusal),
    Framework(laravel::Error),
}

impl From<laravel::Error> for OauthError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<OauthError> for laravel::Error {
    fn from(error: OauthError) -> Self {
        match error {
            OauthError::BadRequest => laravel::abort(400),
            OauthError::Refused(refusal) => laravel::abort_with(403, refusal.message),
            OauthError::Framework(error) => error,
        }
    }
}

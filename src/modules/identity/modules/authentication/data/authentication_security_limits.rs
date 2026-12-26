use serde::Serialize;
use ts_rs::TS;

use super::AuthenticationTokenInput;
use crate::modules::identity::modules::authentication::modules::factor::FactorRenameInput;

/// What the server accepts in the forms of the Security pages, so that the page checks against the server's numbers and holds no copy of them.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticationSecurityLimits {
    pub token_name_max_length: u32,
    pub token_days_max: u32,
    pub passkey_name_max_length: u32,
}

impl AuthenticationSecurityLimits {
    pub fn current() -> Self {
        Self {
            token_name_max_length: AuthenticationTokenInput::NAME_MAX_LENGTH as u32,
            token_days_max: AuthenticationTokenInput::EXPIRES_IN_DAYS_MAX as u32,
            passkey_name_max_length: FactorRenameInput::NAME_MAX_LENGTH as u32,
        }
    }
}

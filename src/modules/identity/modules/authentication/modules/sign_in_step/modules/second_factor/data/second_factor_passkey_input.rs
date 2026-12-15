use serde::Deserialize;

use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::{PasskeyAssertionResponse, PasskeyRegistrationResponse};

/// What the browser sends after the passkey ceremony: either an assertion (proving a passkey the person has) or a registration (a
/// new one, when they have none they can use).
#[derive(Deserialize)]
pub struct SecondFactorPasskeyInput {
    /// `verify` or `setup`.
    pub purpose: String,
    pub name: Option<String>,
    pub assertion: Option<PasskeyAssertionResponse>,
    pub registration: Option<PasskeyRegistrationResponse>,
}

/// Which ceremony the browser asks options for.
#[derive(Deserialize)]
pub struct SecondFactorPasskeyOptionsInput {
    pub purpose: String,
}

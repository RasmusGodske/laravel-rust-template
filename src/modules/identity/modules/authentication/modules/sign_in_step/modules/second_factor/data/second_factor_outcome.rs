use serde::Serialize;
use ts_rs::TS;

use crate::modules::identity::modules::authentication::SignInNext;

/// How an attempt at the step ended.
#[derive(Clone, Debug)]
pub enum SecondFactorOutcome {
    /// The step is done: where the person goes next.
    Passed(SignInNext),
    /// A code or link was sent, or set-up was started: nothing more to say.
    Sent,
    /// The code was wrong, or the thing does not exist: the same answer for both.
    Refused,
    /// Authenticator set-up began: what the person adds to their app.
    AuthenticatorSetup(AuthenticatorSetupShown),
}

/// What the person adds to their authenticator app.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticatorSetupShown {
    pub otpauth_uri: String,
    pub secret: String,
    pub qr_svg: String,
}

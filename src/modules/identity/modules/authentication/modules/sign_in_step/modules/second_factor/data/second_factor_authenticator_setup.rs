use serde::Serialize;
use ts_rs::TS;

/// What the person adds to their authenticator app.
#[derive(Clone, Debug, Serialize, TS)]
pub struct SecondFactorAuthenticatorSetup {
    pub otpauth_uri: String,
    pub secret: String,
    pub qr_svg: String,
}

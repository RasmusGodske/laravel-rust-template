use serde::Serialize;
use ts_rs::TS;

/// What the person needs to add the account to their authenticator app. Shown once, when set-up begins.
#[derive(Clone, Serialize, TS)]
pub struct AuthenticatorCodeSetup {
    /// The address the QR code holds, for apps that open it directly.
    pub otpauth_uri: String,
    /// The secret as text, for typing in by hand.
    pub secret: String,
    /// The QR code as an SVG image.
    pub qr_svg: String,
}

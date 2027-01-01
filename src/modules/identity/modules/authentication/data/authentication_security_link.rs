use serde::Serialize;
use ts_rs::TS;

/// Something a signed-in person can connect to their account through a way to sign in, as the Security page lists it under that way.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticationSecurityLink {
    pub key: String,
    pub label: String,
    /// Whether it is connected to this account already.
    pub linked: bool,
    /// Where "Connect" goes, with a `POST`.
    pub path: String,
}

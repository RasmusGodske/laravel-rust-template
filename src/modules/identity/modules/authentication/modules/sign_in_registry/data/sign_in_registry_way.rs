use serde::Serialize;
use ts_rs::TS;

use super::SignInRegistryGroup;

/// A way to sign in that is on and works, as the sign-in page receives it: the method's key, where it stands, and the method's own data for its part of the page.
#[derive(Clone, Debug, Serialize, TS)]
pub struct SignInRegistryWay {
    pub key: String,
    pub group: SignInRegistryGroup,
    pub order: u32,
    /// What the method's part of the page needs, in the method's own shape.
    #[ts(type = "unknown")]
    pub data: serde_json::Value,
    /// Whether the way can fill the email field by itself (a passkey the browser offers beside the address).
    pub fills_email_field: bool,
}

use serde::Deserialize;
use ts_rs::TS;

use super::PasskeyAssertion;

/// What the page sends to prove a passkey: the credential `navigator.credentials.get` returned, its binary parts base64url.
#[derive(Clone, Debug, Deserialize, TS)]
pub struct PasskeyAssertionResponse {
    /// The credential id, base64url.
    pub id: String,
    pub response: PasskeyAssertion,
}

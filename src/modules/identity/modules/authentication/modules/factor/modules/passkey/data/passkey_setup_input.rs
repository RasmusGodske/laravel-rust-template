use serde::Deserialize;
use ts_rs::TS;

use super::PasskeyRegistrationResponse;

/// What the page sends to finish setting up a passkey.
#[derive(Clone, Debug, Deserialize, TS)]
pub struct PasskeySetupInput {
    /// What the person calls it ("Martin's iPhone"); empty gives "Passkey".
    #[serde(default)]
    pub name: String,
    pub credential: PasskeyRegistrationResponse,
}

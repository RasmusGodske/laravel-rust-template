use serde::Deserialize;

/// What the page sends to ask for the options to make a passkey: whether the passkey must be one the device can find with no address typed, because the caller
/// means to sign in with it (the factor itself knows nothing of why a passkey is made).
#[derive(Clone, Debug, Default, Deserialize)]
pub struct PasskeySetupOptionsInput {
    #[serde(default)]
    pub discoverable: bool,
}

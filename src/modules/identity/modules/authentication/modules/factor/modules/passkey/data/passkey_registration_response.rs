use serde::Deserialize;
use ts_rs::TS;

use super::PasskeyAttestation;

/// What the page sends to finish a registration: the credential `navigator.credentials.create` returned, its binary parts base64url.
#[derive(Clone, Debug, Deserialize, TS)]
pub struct PasskeyRegistrationResponse {
    pub id: String,
    pub response: PasskeyAttestation,
}

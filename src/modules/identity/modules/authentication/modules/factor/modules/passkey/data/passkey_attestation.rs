use serde::Deserialize;
use ts_rs::TS;

/// The browser's answer to a registration, both parts base64url.
#[derive(Clone, Debug, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PasskeyAttestation {
    #[serde(rename = "clientDataJSON")]
    #[ts(rename = "clientDataJSON")]
    pub client_data_json: String,
    pub attestation_object: String,
}

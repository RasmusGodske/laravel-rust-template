use serde::Deserialize;
use ts_rs::TS;

/// The browser's answer to a sign-in, every part base64url.
#[derive(Clone, Debug, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PasskeyAssertion {
    #[serde(rename = "clientDataJSON")]
    #[ts(rename = "clientDataJSON")]
    pub client_data_json: String,
    pub authenticator_data: String,
    pub signature: String,
    pub user_handle: Option<String>,
}

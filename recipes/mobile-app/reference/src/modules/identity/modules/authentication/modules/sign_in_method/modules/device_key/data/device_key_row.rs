use serde::Serialize;
use ts_rs::TS;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::models::DeviceKeySignIn;

/// One phone in a list. It never holds a key.
#[derive(Clone, Debug, Serialize, TS)]
pub struct DeviceKeyRow {
    pub id: String,
    pub label: String,
    pub platform: String,
    pub expires_at: String,
    pub revoked: bool,
    pub last_used_at: Option<String>,
    pub push_registered: bool,
}

impl DeviceKeyRow {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn from_model(
        device: &DeviceKeySignIn,
    ) -> Self {
        Self {
            id: device.id.to_string(),
            label: device.label.clone(),
            platform: device.platform.clone(),
            expires_at: device.expires_at.to_string(),
            revoked: device.revoked_at.is_some(),
            last_used_at: device.last_used_at.as_ref().map(ToString::to_string),
            push_registered: device.push_token.is_some(),
        }
    }
}

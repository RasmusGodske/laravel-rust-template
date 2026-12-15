/// Where a push to a person goes: one phone's token and platform.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DeviceKeyPushTarget {
    pub device_id: String,
    pub platform: String,
    pub token: String,
}

use laravel::model::update;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::DeviceKeySecret;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::models::DeviceKeySignIn;

/// The one place a phone is changed without going out: its key is replaced, its push token set, its use noted.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) struct DeviceKeyUpdateService;

impl DeviceKeyUpdateService {
    /// A key lives this long after it was made or last used.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) const LIFETIME_DAYS: i64 = 365;

    /// Replaces the phone's key with a new one and returns it. The replaced key's hash is kept, so a second use of it is noticed.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn rotate(
        mut device: DeviceKeySignIn,
    ) -> laravel::Result<(DeviceKeySignIn, String)> {
        let key = DeviceKeySecret::generate();
        let key_hash = DeviceKeySecret::hash_of(&key);
        let previous_key_hash = Some(device.key_hash.clone());
        let expires_at: Timestamp = (laravel::now() + Self::LIFETIME_DAYS.days()).into();
        update!(device {
            key_hash,
            previous_key_hash,
            expires_at,
            last_used_at: laravel::now()
        })
        .await?;
        Ok((device, key))
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn set_push_token(
        mut device: DeviceKeySignIn,
        push_token: Option<String>,
    ) -> laravel::Result<DeviceKeySignIn> {
        update!(device { push_token }).await?;
        Ok(device)
    }
}

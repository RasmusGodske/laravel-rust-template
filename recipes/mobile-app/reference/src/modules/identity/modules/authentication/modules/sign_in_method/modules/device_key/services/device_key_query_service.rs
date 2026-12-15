use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{
    DeviceKeyPushTarget, DeviceKeyRefusalReason, DeviceKeySecret,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::models::DeviceKeySignIn;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Every read of phones. It does not care who asks.
pub struct DeviceKeyQueryService;

impl DeviceKeyQueryService {
    /// Whether the phone's key is a way to sign in here: a project switches methods on in config, whoever asks.
    pub fn can_sign_in() -> ActionCheck {
        if laravel::config()
            .section::<AuthenticationConfig>()
            .method_enabled("device_key")
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(DeviceKeyRefusalReason::SignInDisabled)
        }
    }

    /// Where a push to this user goes: every live phone that registered a token.
    pub async fn push_targets(user_id: Uuid) -> laravel::Result<Vec<DeviceKeyPushTarget>> {
        Ok(Self::live_of_user(user_id)
            .await?
            .into_iter()
            .filter_map(|device| {
                device.push_token.map(|token| DeviceKeyPushTarget {
                    device_id: device.id.to_string(),
                    platform: device.platform,
                    token,
                })
            })
            .collect())
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn find(
        id: Uuid,
    ) -> laravel::Result<Option<DeviceKeySignIn>> {
        DeviceKeySignIn::find(id).await
    }

    /// The phone a key is the current key of, by its hash.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn find_by_key(
        key: &str,
    ) -> laravel::Result<Option<DeviceKeySignIn>> {
        if !Self::can_sign_in().is_allowed() {
            return Ok(None);
        }
        DeviceKeySignIn::first_where(DeviceKeySignIn::key_hash.eq(DeviceKeySecret::hash_of(key))).await
    }

    /// The phone a key was the key of until it was replaced, by its hash.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn find_by_replaced_key(
        key: &str,
    ) -> laravel::Result<Option<DeviceKeySignIn>> {
        DeviceKeySignIn::first_where(DeviceKeySignIn::previous_key_hash.eq(DeviceKeySecret::hash_of(key))).await
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn of_user(
        user_id: Uuid,
    ) -> laravel::Result<Vec<DeviceKeySignIn>> {
        DeviceKeySignIn::query()
            .filter(DeviceKeySignIn::user_id.eq(user_id))
            .order_by(DeviceKeySignIn::created_at.desc())
            .get()
            .await
    }

    async fn live_of_user(user_id: Uuid) -> laravel::Result<Vec<DeviceKeySignIn>> {
        DeviceKeySignIn::query()
            .filter(DeviceKeySignIn::user_id.eq(user_id) & DeviceKeySignIn::revoked_at.is_null())
            .get()
            .await
    }
}

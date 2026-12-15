use laravel::model::create;
use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::DeviceKeySecret;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::events::DeviceKeyAdded;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::models::DeviceKeySignIn;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::DeviceKeyUpdateService;

/// The one place a phone is made. It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) struct DeviceKeyCreationService;

impl DeviceKeyCreationService {
    /// Makes a phone for a user and returns it with its key, which is never readable again.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn create(
        actor: &Actor,
        user_id: Uuid,
        label: &str,
        platform: &str,
    ) -> laravel::Result<(DeviceKeySignIn, String)> {
        let key = DeviceKeySecret::generate();
        let key_hash = DeviceKeySecret::hash_of(&key);
        let expires_at: Timestamp = (laravel::now() + DeviceKeyUpdateService::LIFETIME_DAYS.days()).into();
        let device = laravel::db::transaction(async |_| {
            let device = create!(DeviceKeySignIn {
                user_id,
                label,
                platform,
                key_hash,
                expires_at,
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &DeviceKeyAdded {
                    id: device.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(device)
        })
        .await?;
        Ok((device, key))
    }
}

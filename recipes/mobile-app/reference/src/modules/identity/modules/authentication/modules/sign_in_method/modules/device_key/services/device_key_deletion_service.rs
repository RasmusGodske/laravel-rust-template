use laravel::model::update;
use laravel::str::Uuid;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::events::{
    DeviceKeyReplayed, DeviceKeyRevoked,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::models::DeviceKeySignIn;

/// The one place a phone goes out: it is revoked, and the row stays. Erasing a user forgets their phones.
pub struct DeviceKeyDeletionService;

impl DeviceKeyDeletionService {
    /// Signs a phone out for good. It takes the actor only to record who did it.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn revoke(
        actor: &Actor,
        mut device: DeviceKeySignIn,
    ) -> laravel::Result<DeviceKeySignIn> {
        if device.revoked_at.is_none() {
            laravel::db::transaction(async |_| {
                update!(device {
                    revoked_at: laravel::now()
                })
                .await?;
                ActivityCreationService::record(
                    actor,
                    &DeviceKeyRevoked {
                        id: device.id.to_string(),
                    },
                )
                .await?;
                Ok::<_, laravel::Error>(())
            })
            .await?;
        }
        Ok(device)
    }

    /// A replaced key was used again, so a copy of it exists: the phone is signed out for good, and the entry says why.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn revoke_for_replay(
        actor: &Actor,
        mut device: DeviceKeySignIn,
    ) -> laravel::Result<()> {
        if device.revoked_at.is_none() {
            laravel::db::transaction(async |_| {
                update!(device {
                    revoked_at: laravel::now()
                })
                .await?;
                ActivityCreationService::record(
                    actor,
                    &DeviceKeyReplayed {
                        id: device.id.to_string(),
                    },
                )
                .await?;
                Ok::<_, laravel::Error>(())
            })
            .await?;
        }
        Ok(())
    }

    /// Deletes every phone of a user: used when a user is erased.
    pub async fn forget(user_id: Uuid) -> laravel::Result<()> {
        DeviceKeySignIn::query()
            .filter(DeviceKeySignIn::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }
}

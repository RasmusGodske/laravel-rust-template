use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::DeviceKeyError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::{
    DeviceKeyAuthorizationService, DeviceKeyDeletionService, DeviceKeyQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Signing a phone out, for an actor: it asks the authorization service about this phone, then calls the deletion service.
pub struct DeviceKeyDeletionOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> DeviceKeyDeletionOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor sign this phone out? Revoking has no rule about the phone itself.
    pub async fn revoke_check(&self, id: Uuid) -> Result<ActionCheck, DeviceKeyError> {
        let device = DeviceKeyQueryService::find(id).await?.ok_or(DeviceKeyError::NotFound)?;
        Ok(DeviceKeyAuthorizationService::may_revoke_this_device_key(
            self.actor, &device,
        ))
    }

    pub async fn revoke(&self, id: Uuid) -> Result<(), DeviceKeyError> {
        if let Some(refusal) = self.revoke_check(id).await?.refusal {
            return Err(DeviceKeyError::Refused(refusal));
        }
        let device = DeviceKeyQueryService::find(id).await?.ok_or(DeviceKeyError::NotFound)?;
        DeviceKeyDeletionService::revoke(self.actor, device).await?;
        Ok(())
    }
}

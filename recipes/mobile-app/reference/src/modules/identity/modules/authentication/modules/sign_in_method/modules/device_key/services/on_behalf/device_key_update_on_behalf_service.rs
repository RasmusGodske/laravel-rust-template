use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{
    DeviceKeyError, DeviceKeyRow,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::{
    DeviceKeyAuthorizationService, DeviceKeyQueryService, DeviceKeyUpdateService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Changing a phone's record, for an actor: it asks the authorization service about this phone, then calls the update service.
pub struct DeviceKeyUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> DeviceKeyUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor change this phone's record? Changing a push token has no rule about the phone itself.
    pub async fn update_check(&self, id: Uuid) -> Result<ActionCheck, DeviceKeyError> {
        let device = DeviceKeyQueryService::find(id).await?.ok_or(DeviceKeyError::NotFound)?;
        Ok(DeviceKeyAuthorizationService::may_update_this_device_key(
            self.actor, &device,
        ))
    }

    /// Sets, or with `None` clears, the push token of a phone.
    pub async fn register_push_token(&self, id: Uuid, token: Option<String>) -> Result<DeviceKeyRow, DeviceKeyError> {
        if let Some(refusal) = self.update_check(id).await?.refusal {
            return Err(DeviceKeyError::Refused(refusal));
        }
        let device = DeviceKeyQueryService::find(id).await?.ok_or(DeviceKeyError::NotFound)?;
        if device.revoked_at.is_some() {
            return Err(DeviceKeyError::NotFound);
        }
        let device = DeviceKeyUpdateService::set_push_token(device, token).await?;
        Ok(DeviceKeyRow::from_model(&device))
    }
}

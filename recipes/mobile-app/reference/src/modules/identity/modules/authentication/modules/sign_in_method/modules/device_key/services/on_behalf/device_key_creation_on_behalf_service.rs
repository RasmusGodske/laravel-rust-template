use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{
    DeviceKeyError, DeviceKeyIssueInput, DeviceKeyIssued, DeviceKeyRow,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::{
    DeviceKeyAuthorizationService, DeviceKeyCreationService, DeviceKeyQueryService, DeviceKeyUpdateService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Giving a phone a key, for an actor: it asks the authorization service, then calls the creation service (a new phone) or the update
/// service (a phone that already has a record gets a new key).
pub struct DeviceKeyCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> DeviceKeyCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor give a phone a key at all?
    pub fn issue_any_check(&self) -> ActionCheck {
        DeviceKeyAuthorizationService::may_issue_any_device_key(self.actor)
    }

    /// Makes the phone's record and its key, or replaces the key of the record `device_id` names (the person's own, and not revoked).
    pub async fn issue(&self, input: DeviceKeyIssueInput) -> Result<DeviceKeyIssued, DeviceKeyError> {
        if let Some(refusal) = self.issue_any_check().refusal {
            return Err(DeviceKeyError::Refused(refusal));
        }
        let user_id = self.actor.user_id().ok_or(DeviceKeyError::NotFound)?;
        let existing = match input.device_id {
            Some(id) => DeviceKeyQueryService::find(id)
                .await?
                .filter(|device| device.user_id == user_id && device.revoked_at.is_none()),
            None => None,
        };
        let (device, key) = match existing {
            Some(device) => DeviceKeyUpdateService::rotate(device).await?,
            None => DeviceKeyCreationService::create(self.actor, user_id, &input.label, &input.platform).await?,
        };
        Ok(DeviceKeyIssued {
            next: None,
            device: DeviceKeyRow::from_model(&device),
            key,
        })
    }
}

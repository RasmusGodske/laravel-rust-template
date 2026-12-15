use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{
    DeviceKeyError, DeviceKeyRow,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::{
    DeviceKeyAuthorizationService, DeviceKeyQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading phones for an actor: it asks the authorization service, then the query service, and returns data.
pub struct DeviceKeyQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> DeviceKeyQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor list phones of their own at all?
    pub fn list_own_any_check(&self) -> ActionCheck {
        DeviceKeyAuthorizationService::may_list_any_own_device_key(self.actor)
    }

    pub async fn own_rows(&self) -> Result<Vec<DeviceKeyRow>, DeviceKeyError> {
        if let Some(refusal) = self.list_own_any_check().refusal {
            return Err(DeviceKeyError::Refused(refusal));
        }
        let user_id = self.actor.user_id().ok_or(DeviceKeyError::NotFound)?;
        Ok(DeviceKeyQueryService::of_user(user_id)
            .await?
            .iter()
            .map(DeviceKeyRow::from_model)
            .collect())
    }
}

use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{
    DeviceKeyIssued, DeviceKeyRow, DeviceKeySignInOutcome,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::{
    DeviceKeyAuthorizationService, DeviceKeyDeletionService, DeviceKeyQueryService, DeviceKeyUpdateService,
};
use crate::modules::identity::modules::authentication::{AuthenticationSignInMethodKind, SignInDoorService, SignInNext, Visitor};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Signing in with a phone's key, for an actor: it asks the authorization service and the method's own rule, checks the key, goes through
/// the sign-in door, and only then replaces the key.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) struct DeviceKeySignInCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> DeviceKeySignInCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Not found where the method is not switched on.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) async fn sign_in(
        &self,
        session: &Session,
        visitor: &Visitor,
        key: &str,
    ) -> laravel::Result<DeviceKeySignInOutcome> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                DeviceKeyAuthorizationService::may_sign_in_any_device_key(self.actor),
                DeviceKeyQueryService::can_sign_in(),
            ])
            .is_allowed(),
            404,
        )?;
        let Some(device) = DeviceKeyQueryService::find_by_key(key).await? else {
            // A key that was replaced is a copy: the phone it belonged to is signed out for good.
            if let Some(copied) = DeviceKeyQueryService::find_by_replaced_key(key).await? {
                DeviceKeyDeletionService::revoke_for_replay(self.actor, copied).await?;
            }
            SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("device_key"), None, visitor).await?;
            return Ok(DeviceKeySignInOutcome::Refused);
        };
        let user_id = device.user_id;
        if device.revoked_at.is_some() || device.expires_at <= laravel::now().into() {
            SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("device_key"), Some(user_id), visitor)
                .await?;
            return Ok(DeviceKeySignInOutcome::Refused);
        }
        // The key is one factor: when the project asks for a second one, the phone is sent on to the step.
        let next = SignInDoorService::complete(session, user_id, AuthenticationSignInMethodKind::named("device_key"), visitor).await?;
        let Some(destination) = next.destination() else {
            return Ok(DeviceKeySignInOutcome::Refused);
        };
        let next = (next != SignInNext::SignedIn).then_some(destination);
        let (device, key) = DeviceKeyUpdateService::rotate(device).await?;
        Ok(DeviceKeySignInOutcome::SignedIn(DeviceKeyIssued {
            next,
            device: DeviceKeyRow::from_model(&device),
            key,
        }))
    }
}

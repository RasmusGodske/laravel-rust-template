//! The only place that decides who may do what with a phone's key. Whether anyone is signed in is the route group's job, not this
//! service's.

use crate::modules::identity::modules::actor::{Actor, Performer};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::DeviceKeyRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::models::DeviceKeySignIn;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) struct DeviceKeyAuthorizationService;

impl DeviceKeyAuthorizationService {
    /// A person acting as a user (through the browser, not through a token) may give their phone a key.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn may_issue_any_device_key(
        actor: &Actor,
    ) -> ActionCheck {
        if matches!(actor.performer, Performer::User(_)) && actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(DeviceKeyRefusalReason::UserOnly)
        }
    }

    /// Only a person has phones of their own to list.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn may_list_any_own_device_key(
        actor: &Actor,
    ) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(DeviceKeyRefusalReason::UserOnly)
        }
    }

    /// The owner signs their phone out, and registers its push token.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn may_revoke_this_device_key(
        actor: &Actor,
        device: &DeviceKeySignIn,
    ) -> ActionCheck {
        Self::owner_only(actor, device)
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn may_update_this_device_key(
        actor: &Actor,
        device: &DeviceKeySignIn,
    ) -> ActionCheck {
        Self::owner_only(actor, device)
    }

    /// Anyone holding a key may try it: the key is the proof.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn may_sign_in_any_device_key(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    fn owner_only(actor: &Actor, device: &DeviceKeySignIn) -> ActionCheck {
        if actor.user_id() == Some(device.user_id) {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(DeviceKeyRefusalReason::NotOwner)
        }
    }
}

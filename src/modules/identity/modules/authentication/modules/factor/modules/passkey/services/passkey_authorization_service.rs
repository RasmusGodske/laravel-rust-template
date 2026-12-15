//! Who may use passkeys: a person their own. Signing in with one needs no one signed in.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeyRefusalReason;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyAuthorizationService;

impl PasskeyAuthorizationService {
    /// Only a person has passkeys of their own to set up or to prove with.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn may_use_any_own_passkey(
        actor: &Actor,
    ) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(PasskeyRefusalReason::PersonOnly)
        }
    }

    /// Anyone may try to sign in with a passkey; the proof is the signature.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn may_sign_in_any_passkey(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }
}

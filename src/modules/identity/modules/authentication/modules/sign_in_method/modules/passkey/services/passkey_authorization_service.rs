//! Whether a project switched passkeys on is a config rule (`PasskeySignInCreationOnBehalfService::can_sign_in`), so no person rule exists yet;
//! a project replaces this body with its own. Whether anyone is signed in is the route group's job, not this service's.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) struct PasskeyAuthorizationService;

impl PasskeyAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) fn may_sign_in_any_passkey(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }
}

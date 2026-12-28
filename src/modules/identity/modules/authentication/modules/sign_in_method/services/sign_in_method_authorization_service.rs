//! Who may create users, and how, about the person acting. Whether an admin may is the user module's say, and which ways are open is
//! configuration (`RegistrationCreationService::can_sign_up` / `can_invite`): so no person rule exists yet, and a project
//! replaces these bodies with its own. Whether anyone is signed in is the route group's job, not this service's.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) struct SignInMethodAuthorizationService;

impl SignInMethodAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) fn may_sign_up_any_account(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) fn may_ask_next_any_address(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) fn may_invite_any_account(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }
}

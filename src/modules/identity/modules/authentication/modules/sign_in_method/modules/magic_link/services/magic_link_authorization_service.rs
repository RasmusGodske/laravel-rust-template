//! Who may sign in with a link, about the person acting. Whether the method is switched on is a config rule
//! (`MagicLinkConsumeUpdateService::can_sign_in`), so no person rule exists yet; a project replaces this body with its own.
//! Whether anyone is signed in is the route group's job, not this service's.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkAuthorizationService;

impl MagicLinkAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) fn may_sign_in_any_magic_link(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }
}

//! Who may sign in with a provider, about the person acting. Whether the method is switched on and whether the fake provider exists
//! are config rules (`OidcSignInQueryService::can_sign_in`, `OidcFakeLinkCreationService::can_sign_in_as`), so no person rule
//! exists yet; a project replaces these bodies with its own. Whether anyone is signed in is the route group's job, not this
//! service's.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcAuthorizationService;

impl OidcAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn may_sign_in_any_oidc(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn may_sign_in_any_fake_oidc(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }
}

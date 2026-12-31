//! Who may sign in with a provider, about the person acting, and who may manage the providers: administrators, as the user module says. Whether the method
//! is switched on and whether the fake provider exists are config rules (`OidcSignInQueryService::can_sign_in`, `OidcFakeLinkCreationService::can_sign_in_as`).
//! Whether anyone is signed in is the route group's job, not this service's.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcAuthorizationService;

impl OidcAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn may_sign_in_any_oidc(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    /// Connecting a provider to an account is for a person who is signed in, and only to their own: the actor's user is the one it is for. Whether they proved it is
    /// them recently is the step-up check, which the action asks of the factor module.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn may_connect_any_oidc_account(
        actor: &Actor,
    ) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(OidcRefusalReason::NotSignedIn)
        }
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn may_sign_in_any_fake_oidc(
        _actor: &Actor,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn may_list_any_oidc_provider(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_oidc_provider(actor).await
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn may_create_any_oidc_provider(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_oidc_provider(actor).await
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn may_update_any_oidc_provider(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_oidc_provider(actor).await
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn may_delete_any_oidc_provider(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_oidc_provider(actor).await
    }

    async fn may_manage_any_oidc_provider(actor: &Actor) -> ActionCheck {
        if UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(OidcRefusalReason::NotAdmin)
        }
    }
}

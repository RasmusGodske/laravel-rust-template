//! The only place that decides who may see and revoke sessions (the rules about the person acting): a user their own, an
//! admin anyone's. Whether anyone is signed in is the route group's job, not this service's.

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::AuthenticationRefusalReason;
use crate::modules::identity::modules::authentication::models::UserSession;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication) struct AuthenticationAuthorizationService;

impl AuthenticationAuthorizationService {
    /// Only a person has sessions of their own.
    pub(in crate::modules::identity::modules::authentication) fn may_list_any_session(actor: &Actor) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(AuthenticationRefusalReason::PersonOnly)
        }
    }

    /// Their own session, or anyone's for an admin.
    pub(in crate::modules::identity::modules::authentication) async fn may_revoke_this_session(
        actor: &Actor,
        session: &UserSession,
    ) -> ActionCheck {
        Self::may_revoke_all_sessions_of_this_user(actor, session.user_id).await
    }

    /// Everything one user holds: their own, or anyone's for an admin.
    pub(in crate::modules::identity::modules::authentication) async fn may_revoke_all_sessions_of_this_user(
        actor: &Actor,
        user_id: Uuid,
    ) -> ActionCheck {
        if actor.user_id() == Some(user_id)
            || UserQueryOnBehalfService::new(actor)
                .manage_actors_check()
                .await
                .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(AuthenticationRefusalReason::OwnerOrAdminOnly)
        }
    }

    /// Only an administrator runs the retention by hand (the schedule runs it with no actor).
    pub(in crate::modules::identity::modules::authentication) async fn may_run_any_retention(
        actor: &Actor,
    ) -> ActionCheck {
        UserQueryOnBehalfService::new(actor).manage_actors_check().await
    }
}

//! The only place that decides who may do what with users, and the only place that reads the admin flag. Whether anyone is
//! signed in is the route group's job, not this service's.
//!
//! The scope is in the name: `may_disable_any_user(actor)` asks about the person alone (a button, a menu),
//! `may_disable_this_user(actor, user)` about one user at call time. Every answer is an action check; the reasons are
//! `UserRefusalReason`. Rules about the user itself are `can_` functions of the action's own service.

use crate::modules::identity::modules::actor::{Actor, Principal};
use crate::modules::identity::modules::user::data::UserRefusalReason;
use crate::modules::identity::modules::user::models::User;
use crate::modules::identity::modules::user::services::UserQueryService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::user) struct UserAuthorizationService;

impl UserAuthorizationService {
    /// Create, change, disable and erase users and service accounts; see each actor's activity. Everything admin-only asks
    /// this, never the flag itself.
    pub(in crate::modules::identity::modules::user) async fn may_manage_any_user(actor: &Actor) -> ActionCheck {
        let Principal::User(id) = actor.principal else {
            return ActionCheck::refused(UserRefusalReason::NotAdmin);
        };
        match UserQueryService::find(id).await {
            Ok(Some(user)) if user.is_admin && user.disabled_at.is_none() => ActionCheck::allowed(),
            _ => ActionCheck::refused(UserRefusalReason::NotAdmin),
        }
    }

    pub(in crate::modules::identity::modules::user) async fn may_list_any_user(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    /// An admin invites a user.
    pub(in crate::modules::identity::modules::user) async fn may_invite_any_user(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    /// Whether the actor may make an admin: admins only. (The first admin is made from the command line, by `register_first_admin`.)
    pub(in crate::modules::identity::modules::user) async fn may_grant_admin_any_user(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_see_any_user_activity(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    /// The identity provider's word about the admin flag is applied by the sign-in through that provider, whose visitor is not signed in yet: a person who is
    /// signed in cannot use it to set their own flag.
    pub(in crate::modules::identity::modules::user) fn may_follow_provider_admin_any_user(
        actor: &Actor,
    ) -> ActionCheck {
        if matches!(actor.principal, Principal::Anonymous) {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(UserRefusalReason::NotProviderSignIn)
        }
    }

    /// Everyone changes their own profile, and only their own.
    pub(in crate::modules::identity::modules::user) fn may_update_this_user_profile(
        actor: &Actor,
        user: &User,
    ) -> ActionCheck {
        if actor.user_id() == Some(user.id) {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(UserRefusalReason::NotOwnProfile)
        }
    }

    pub(in crate::modules::identity::modules::user) async fn may_set_admin_this_user(
        actor: &Actor,
        _user: &User,
    ) -> ActionCheck {
        Self::may_grant_admin_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_disable_any_user(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_disable_this_user(
        actor: &Actor,
        _user: &User,
    ) -> ActionCheck {
        Self::may_disable_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_enable_any_user(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_enable_this_user(
        actor: &Actor,
        _user: &User,
    ) -> ActionCheck {
        Self::may_enable_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_erase_any_user(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_user(actor).await
    }

    pub(in crate::modules::identity::modules::user) async fn may_erase_this_user(
        actor: &Actor,
        _user: &User,
    ) -> ActionCheck {
        Self::may_erase_any_user(actor).await
    }

    /// An actor sees entries about a user when it is that user, or manages actors.
    pub(in crate::modules::identity::modules::user) async fn may_see_this_user_activity(
        actor: &Actor,
        id: &str,
    ) -> ActionCheck {
        if actor.user_id().is_some_and(|own| own.to_string() == id) {
            return ActionCheck::allowed();
        }
        Self::may_manage_any_user(actor).await
    }
}

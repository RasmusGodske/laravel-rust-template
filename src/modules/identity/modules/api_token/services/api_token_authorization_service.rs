//! The only place that decides who may do what with API tokens. Whether anyone is signed in is the route group's job, not this
//! service's.
//!
//! The scope is in the name: `may_revoke_any_api_token(actor)` asks about the person alone (a button),
//! `may_revoke_this_api_token(actor, token)` about one token at call time. Every answer is an action check; the reasons are
//! `ApiTokenRefusalReason`.

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::{Actor, Performer};
use crate::modules::identity::modules::api_token::data::ApiTokenRefusalReason;
use crate::modules::identity::modules::api_token::models::ApiToken;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::api_token) struct ApiTokenAuthorizationService;

impl ApiTokenAuthorizationService {
    /// A person acting as a user (through the browser, not through another token) may make tokens for themselves.
    pub(in crate::modules::identity::modules::api_token) fn may_create_any_api_token_for_self(
        actor: &Actor,
    ) -> ActionCheck {
        if matches!(actor.performer, Performer::User(_)) && actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(ApiTokenRefusalReason::UserOnly)
        }
    }

    /// Admins make tokens for service accounts.
    pub(in crate::modules::identity::modules::api_token) async fn may_create_any_api_token_for_service_account(
        actor: &Actor,
    ) -> ActionCheck {
        if Self::admin_check(actor).await.is_allowed() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(ApiTokenRefusalReason::NotAdmin)
        }
    }

    /// Only a person has tokens of their own to list.
    pub(in crate::modules::identity::modules::api_token) fn may_list_any_own_api_token(actor: &Actor) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(ApiTokenRefusalReason::UserOnly)
        }
    }

    /// The owner revokes their own tokens; admins revoke any.
    pub(in crate::modules::identity::modules::api_token) async fn may_revoke_this_api_token(
        actor: &Actor,
        token: &ApiToken,
    ) -> ActionCheck {
        if token.user_id.is_some() && token.user_id == actor.user_id() {
            return ActionCheck::allowed();
        }
        Self::owner_or_admin(actor, false).await
    }

    pub(in crate::modules::identity::modules::api_token) async fn may_revoke_all_api_tokens_of_this_user(
        actor: &Actor,
        user_id: Uuid,
    ) -> ActionCheck {
        Self::owner_or_admin(actor, actor.user_id() == Some(user_id)).await
    }

    async fn owner_or_admin(actor: &Actor, is_owner: bool) -> ActionCheck {
        if is_owner || Self::admin_check(actor).await.is_allowed() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(ApiTokenRefusalReason::NotOwnerOrAdmin)
        }
    }

    async fn admin_check(actor: &Actor) -> ActionCheck {
        UserQueryOnBehalfService::new(actor).manage_actors_check().await
    }
}

//! The only place that decides who may do what with MCP apps and the consent step (the rules about the person acting). A
//! person acts for themselves; whoever the user module says may manage actors can also revoke another person's apps. The OAuth
//! endpoints (discovery, registration, tokens) are spoken by clients with no sign-in: they need no authorization. Whether
//! anyone is signed in is the route group's job, not this service's.

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::mcp::modules::app::data::McpAppRefusalReason;
use crate::modules::mcp::modules::app::models::McpApp;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::mcp::modules::app) struct McpAppAuthorizationService;

impl McpAppAuthorizationService {
    /// Only a person has apps of their own.
    pub(in crate::modules::mcp::modules::app) fn may_list_any_mcp_app(actor: &Actor) -> ActionCheck {
        Self::person_only(actor)
    }

    /// Only a person can approve an MCP client.
    pub(in crate::modules::mcp::modules::app) fn may_approve_any_mcp_client(actor: &Actor) -> ActionCheck {
        Self::person_only(actor)
    }

    pub(in crate::modules::mcp::modules::app) async fn may_revoke_this_mcp_app(
        actor: &Actor,
        app: &McpApp,
    ) -> ActionCheck {
        Self::owner_or_admin(actor, app.user_id).await
    }

    pub(in crate::modules::mcp::modules::app) async fn may_revoke_all_mcp_apps_of_this_user(
        actor: &Actor,
        user_id: Uuid,
    ) -> ActionCheck {
        Self::owner_or_admin(actor, user_id).await
    }

    fn person_only(actor: &Actor) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(McpAppRefusalReason::PersonOnly)
        }
    }

    async fn owner_or_admin(actor: &Actor, owner_id: Uuid) -> ActionCheck {
        if actor.user_id() == Some(owner_id)
            || UserQueryOnBehalfService::new(actor)
                .manage_actors_check()
                .await
                .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(McpAppRefusalReason::OwnerOrAdminOnly)
        }
    }
}

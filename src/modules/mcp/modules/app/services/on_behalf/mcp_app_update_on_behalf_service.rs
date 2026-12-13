use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::McpAppError;
use crate::modules::mcp::modules::app::services::{
    McpAppAuthorizationService, McpAppQueryService, McpAppUpdateService,
};

/// Changing MCP apps for an actor: it asks the authorization service, then calls the update service.
pub struct McpAppUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> McpAppUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Revokes a connection: its next call is refused. The owner may, and so may an admin.
    pub async fn revoke(&self, id: Uuid) -> Result<(), McpAppError> {
        let Some(app) = McpAppQueryService::find(id).await? else {
            return Ok(());
        };
        if let Some(refusal) = McpAppAuthorizationService::may_revoke_this_mcp_app(self.actor, &app)
            .await
            .refusal
        {
            return Err(McpAppError::Refused(refusal));
        }
        McpAppUpdateService::revoke(self.actor, app).await?;
        Ok(())
    }

    /// Revokes every connection of a user, for the single revocation service.
    pub async fn revoke_all_of_user(&self, user_id: Uuid) -> Result<(), McpAppError> {
        if let Some(refusal) = McpAppAuthorizationService::may_revoke_all_mcp_apps_of_this_user(self.actor, user_id)
            .await
            .refusal
        {
            return Err(McpAppError::Refused(refusal));
        }
        for app in McpAppQueryService::of_user(user_id).await? {
            McpAppUpdateService::revoke(self.actor, app).await?;
        }
        Ok(())
    }
}

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::{McpAppError, McpAppRow};
use crate::modules::mcp::modules::app::services::{McpAppAuthorizationService, McpAppQueryService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading MCP apps for an actor: it asks the authorization service, then the query service, and returns data.
pub struct McpAppQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> McpAppQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor list MCP apps at all? A menu hides the entry on a refusal.
    pub fn list_any_check(&self) -> ActionCheck {
        McpAppAuthorizationService::may_list_any_mcp_app(self.actor)
    }

    /// The person's own connected apps.
    pub async fn list_own(&self) -> Result<Vec<McpAppRow>, McpAppError> {
        if let Some(refusal) = self.list_any_check().refusal {
            return Err(McpAppError::Refused(refusal));
        }
        let user_id = self
            .actor
            .user_id()
            .ok_or_else(|| laravel::Error::msg("the list check allows only a person"))?;
        Ok(McpAppQueryService::of_user(user_id)
            .await?
            .iter()
            .map(McpAppRow::from_model)
            .collect())
    }
}

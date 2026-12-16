use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on MCP apps can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum McpAppRefusalReason {
    /// Authorization: only a person has apps of their own and can approve a client.
    PersonOnly,
    /// Authorization: an app is revoked by its owner, or by someone who may manage actors.
    OwnerOrAdminOnly,
}

impl RefusalReason for McpAppRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::PersonOnly => "mcp_app.person_only",
            Self::OwnerOrAdminOnly => "mcp_app.owner_or_admin_only",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::PersonOnly => {
                TranslationQueryService::text_now("mcp-app-mcp-app-refusal-reason-only-a-person-can-do", &[])
            }
            Self::OwnerOrAdminOnly => {
                TranslationQueryService::text_now("mcp-app-mcp-app-refusal-reason-only-the-owner-of-an", &[])
            }
        }
    }
}

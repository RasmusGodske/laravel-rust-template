use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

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
            Self::PersonOnly => "Only a person can do this.".to_owned(),
            Self::OwnerOrAdminOnly => "Only the owner of an app, or an admin, can revoke it.".to_owned(),
        }
    }
}

use serde::Serialize;
use ts_rs::TS;

use crate::modules::mcp::modules::app::models::McpApp;

#[derive(Clone, Debug, Serialize, TS)]
pub struct McpAppRow {
    pub id: String,
    pub name: String,
    pub connected_at: String,
    pub last_used_at: Option<String>,
    pub revoked: bool,
}

impl McpAppRow {
    pub(in crate::modules::mcp::modules::app) fn from_model(app: &McpApp) -> Self {
        Self {
            id: app.id.to_string(),
            name: app.name.clone(),
            connected_at: app.created_at.to_string(),
            last_used_at: app.last_used_at.as_ref().map(ToString::to_string),
            revoked: app.revoked_at.is_some(),
        }
    }
}

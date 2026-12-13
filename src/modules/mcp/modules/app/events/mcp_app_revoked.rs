use super::MCP_APP_SUBJECT;
use crate::simple_event;

simple_event!(
    McpAppRevoked,
    "mcp_app.revoked",
    MCP_APP_SUBJECT,
    "An MCP app was revoked"
);

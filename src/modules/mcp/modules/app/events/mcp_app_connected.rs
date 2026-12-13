use super::MCP_APP_SUBJECT;
use crate::simple_event;

simple_event!(
    McpAppConnected,
    "mcp_app.connected",
    MCP_APP_SUBJECT,
    "An MCP client was connected"
);

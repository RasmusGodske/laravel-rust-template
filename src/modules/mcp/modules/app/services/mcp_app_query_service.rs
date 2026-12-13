use laravel::str::Uuid;

use crate::modules::mcp::modules::app::models::McpApp;

/// Reads MCP apps. It does not care who asks.
pub(in crate::modules::mcp::modules::app) struct McpAppQueryService;

impl McpAppQueryService {
    pub(in crate::modules::mcp::modules::app) async fn find(id: Uuid) -> laravel::Result<Option<McpApp>> {
        McpApp::find(id).await
    }

    pub(in crate::modules::mcp::modules::app) async fn by_access_hash(hash: &str) -> laravel::Result<Option<McpApp>> {
        McpApp::first_where(McpApp::access_hash.eq(hash)).await
    }

    pub(in crate::modules::mcp::modules::app) async fn by_refresh_hash(hash: &str) -> laravel::Result<Option<McpApp>> {
        McpApp::first_where(McpApp::refresh_hash.eq(hash)).await
    }

    pub(in crate::modules::mcp::modules::app) async fn of_user(user_id: Uuid) -> laravel::Result<Vec<McpApp>> {
        McpApp::query()
            .filter(McpApp::user_id.eq(user_id))
            .order_by(McpApp::created_at.desc())
            .get()
            .await
    }
}

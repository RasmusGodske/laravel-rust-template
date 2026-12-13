use laravel::model::update;
use laravel::time::Timestamp;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::events::McpAppRevoked;
use crate::modules::mcp::modules::app::models::McpApp;

/// The one place an MCP app is changed: rotated, touched, revoked.
pub(in crate::modules::mcp::modules::app) struct McpAppUpdateService;

impl McpAppUpdateService {
    pub(in crate::modules::mcp::modules::app) async fn rotate(
        mut app: McpApp,
        access_hash: &str,
        access_expires_at: Timestamp,
        refresh_hash: &str,
        refresh_expires_at: Timestamp,
    ) -> laravel::Result<McpApp> {
        update!(app {
            access_hash,
            access_expires_at,
            refresh_hash,
            refresh_expires_at,
        })
        .await?;
        Ok(app)
    }

    pub(in crate::modules::mcp::modules::app) async fn touch(mut app: McpApp) -> laravel::Result<()> {
        update!(app {
            last_used_at: laravel::now()
        })
        .await?;
        Ok(())
    }

    /// Revokes a connection and writes the entry in the same transaction. Revoking a revoked one changes nothing.
    pub(in crate::modules::mcp::modules::app) async fn revoke(actor: &Actor, mut app: McpApp) -> laravel::Result<()> {
        if app.revoked_at.is_some() {
            return Ok(());
        }
        laravel::db::transaction(async |_| {
            update!(app {
                revoked_at: laravel::now()
            })
            .await?;
            ActivityCreationService::record(actor, &McpAppRevoked { id: app.id.to_string() }).await?;
            Ok::<_, laravel::Error>(())
        })
        .await
    }
}

use laravel::model::create;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::{Actor, Performer, Principal};
use crate::modules::mcp::modules::app::data::NewMcpApp;
use crate::modules::mcp::modules::app::events::McpAppConnected;
use crate::modules::mcp::modules::app::models::McpApp;

/// The one place an MCP app is created: when a client trades its code for tokens.
pub(in crate::modules::mcp::modules::app) struct McpAppCreationService;

impl McpAppCreationService {
    /// A new connection, with the entry that says it was made (performer: the app, principal: the person).
    pub(in crate::modules::mcp::modules::app) async fn connect(app: NewMcpApp<'_>) -> laravel::Result<McpApp> {
        laravel::db::transaction(async |_| {
            let saved = create!(McpApp {
                user_id: app.user_id,
                client_id: app.client_id,
                name: app.name,
                access_hash: app.access_hash,
                access_expires_at: app.access_expires_at,
                refresh_hash: app.refresh_hash,
                refresh_expires_at: app.refresh_expires_at,
            })
            .await?;
            let actor = Actor {
                principal: Principal::User(app.user_id),
                performer: Performer::McpApp(saved.id),
            };
            ActivityCreationService::record(
                &actor,
                &McpAppConnected {
                    id: saved.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(saved)
        })
        .await
    }
}

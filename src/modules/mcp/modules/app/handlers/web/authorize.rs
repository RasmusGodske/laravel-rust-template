use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::AuthorizeQuery;
use crate::modules::mcp::modules::app::data_views::McpAppConsentDataView;

/// The consent page.
pub async fn authorize(
    actor: Actor,
    laravel::axum::extract::Query(query): laravel::axum::extract::Query<AuthorizeQuery>,
) -> laravel::Result<Page> {
    Ok(McpAppConsentDataView::new(&actor).view(query).await?.render())
}

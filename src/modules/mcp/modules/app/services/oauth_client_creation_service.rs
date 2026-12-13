use laravel::model::create;

use crate::modules::mcp::modules::app::models::OauthClient;

/// The one place an OAuth client is registered.
pub(in crate::modules::mcp::modules::app) struct OauthClientCreationService;

impl OauthClientCreationService {
    pub(in crate::modules::mcp::modules::app) async fn register(
        name: &str,
        redirect_uris: &str,
    ) -> laravel::Result<OauthClient> {
        create!(OauthClient { name, redirect_uris }).await
    }
}

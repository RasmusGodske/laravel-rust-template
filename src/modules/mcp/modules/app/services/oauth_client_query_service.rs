use laravel::str::Uuid;

use crate::modules::mcp::modules::app::models::OauthClient;

/// Reads registered OAuth clients.
pub(in crate::modules::mcp::modules::app) struct OauthClientQueryService;

impl OauthClientQueryService {
    pub(in crate::modules::mcp::modules::app) async fn find(id: Uuid) -> laravel::Result<Option<OauthClient>> {
        OauthClient::find(id).await
    }
}

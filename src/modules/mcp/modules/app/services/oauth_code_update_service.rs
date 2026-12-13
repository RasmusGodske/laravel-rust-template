use laravel::model::update;

use crate::modules::mcp::modules::app::models::OauthCode;

/// The one place an authorization code is changed: it is spent.
pub(in crate::modules::mcp::modules::app) struct OauthCodeUpdateService;

impl OauthCodeUpdateService {
    pub(in crate::modules::mcp::modules::app) async fn spend(mut code: OauthCode) -> laravel::Result<()> {
        update!(code {
            used_at: laravel::now()
        })
        .await?;
        Ok(())
    }
}

use laravel::model::create;
use laravel::str::Uuid;
use laravel::time::Timestamp;

use crate::modules::mcp::modules::app::models::OauthCode;

/// The one place an authorization code is stored.
pub(in crate::modules::mcp::modules::app) struct OauthCodeCreationService;

impl OauthCodeCreationService {
    pub(in crate::modules::mcp::modules::app) async fn issue(
        code_hash: &str,
        client_id: Uuid,
        user_id: Uuid,
        redirect_uri: &str,
        code_challenge: &str,
        expires_at: Timestamp,
    ) -> laravel::Result<()> {
        create!(OauthCode {
            code_hash,
            client_id,
            user_id,
            redirect_uri,
            code_challenge,
            expires_at,
        })
        .await?;
        Ok(())
    }
}

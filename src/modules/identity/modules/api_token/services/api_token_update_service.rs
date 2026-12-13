use laravel::model::update;

use crate::modules::identity::modules::api_token::models::ApiToken;

/// The one place a token is changed without going out: the moment it was last used.
pub(in crate::modules::identity::modules::api_token) struct ApiTokenUpdateService;

impl ApiTokenUpdateService {
    pub(in crate::modules::identity::modules::api_token) async fn touch(mut token: ApiToken) -> laravel::Result<()> {
        update!(token {
            last_used_at: laravel::now()
        })
        .await?;
        Ok(())
    }
}

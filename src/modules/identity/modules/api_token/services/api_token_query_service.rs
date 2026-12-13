use laravel::str::Uuid;

use crate::modules::identity::modules::api_token::data::ApiTokenSecret;
use crate::modules::identity::modules::api_token::models::ApiToken;

/// Every read of API tokens. It does not care who asks.
pub(in crate::modules::identity::modules::api_token) struct ApiTokenQueryService;

impl ApiTokenQueryService {
    pub(in crate::modules::identity::modules::api_token) async fn find(id: Uuid) -> laravel::Result<Option<ApiToken>> {
        ApiToken::find(id).await
    }

    /// The token a secret belongs to, by its hash.
    pub(in crate::modules::identity::modules::api_token) async fn find_by_secret(
        secret: &str,
    ) -> laravel::Result<Option<ApiToken>> {
        ApiToken::first_where(ApiToken::token_hash.eq(ApiTokenSecret::hash_of(secret))).await
    }

    pub(in crate::modules::identity::modules::api_token) async fn of_user(
        user_id: Uuid,
    ) -> laravel::Result<Vec<ApiToken>> {
        ApiToken::query()
            .filter(ApiToken::user_id.eq(user_id))
            .order_by(ApiToken::created_at.desc())
            .get()
            .await
    }

    pub(in crate::modules::identity::modules::api_token) async fn live_of_user(
        user_id: Uuid,
    ) -> laravel::Result<Vec<ApiToken>> {
        ApiToken::query()
            .filter(ApiToken::user_id.eq(user_id) & ApiToken::revoked_at.is_null())
            .get()
            .await
    }
}

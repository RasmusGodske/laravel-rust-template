use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcRefreshToken;

/// Every read of the refresh tokens kept.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenQueryService;

impl OidcRefreshTokenQueryService {
    /// The tokens whose provider was last asked `minutes` ago or more, the longest ago first, at most `limit`.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn due(
        minutes: i64,
        limit: u64,
    ) -> laravel::Result<Vec<OidcRefreshToken>> {
        let before: Timestamp = (laravel::now() - minutes.minutes()).into();
        OidcRefreshToken::query()
            .filter(OidcRefreshToken::checked_at.lt(before))
            .order_by(OidcRefreshToken::checked_at.asc())
            .limit(limit)
            .get()
            .await
    }

    /// The token kept for a person at a provider, if there is one.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn find(
        provider: &str,
        subject: &str,
    ) -> laravel::Result<Option<OidcRefreshToken>> {
        OidcRefreshToken::first_where(OidcRefreshToken::provider.eq(provider) & OidcRefreshToken::subject.eq(subject))
            .await
    }

    /// How many tokens are encrypted with a previous key.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn count_on_previous_key()
    -> laravel::Result<u64> {
        Ok(OidcRefreshToken::query()
            .get()
            .await?
            .iter()
            .filter(|row| row.refresh_token_encrypted.uses_previous_key())
            .count() as u64)
    }
}

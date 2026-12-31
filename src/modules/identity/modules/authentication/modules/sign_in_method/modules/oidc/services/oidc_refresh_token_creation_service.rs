use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcRefreshToken;

/// The one place a refresh token is first kept.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenCreationService;

impl OidcRefreshTokenCreationService {
    /// Keeps the token a provider gave a person at their first sign-in through it.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn create(
        user_id: Uuid,
        provider: &str,
        subject: &str,
        token: &str,
    ) -> laravel::Result<()> {
        create!(OidcRefreshToken {
            user_id,
            provider,
            subject,
            refresh_token_encrypted: token.to_owned(),
            checked_at: laravel::now(),
        })
        .await?;
        Ok(())
    }
}

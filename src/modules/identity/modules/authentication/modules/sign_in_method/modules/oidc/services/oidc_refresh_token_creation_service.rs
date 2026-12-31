use laravel::model::{create, update};
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcRefreshToken;

/// The one place a refresh token is kept.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenCreationService;

impl OidcRefreshTokenCreationService {
    /// Keeps the token the provider gave at this sign-in, in place of the one kept before for this person and provider.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn keep(
        user_id: Uuid,
        provider: &str,
        subject: &str,
        token: &str,
    ) -> laravel::Result<()> {
        let existing = OidcRefreshToken::first_where(
            OidcRefreshToken::provider.eq(provider) & OidcRefreshToken::subject.eq(subject),
        )
        .await?;
        match existing {
            Some(mut row) => {
                update!(row {
                    user_id,
                    refresh_token_encrypted: token.to_owned(),
                    checked_at: laravel::now(),
                })
                .await?;
            }
            None => {
                create!(OidcRefreshToken {
                    user_id,
                    provider,
                    subject,
                    refresh_token_encrypted: token.to_owned(),
                    checked_at: laravel::now(),
                })
                .await?;
            }
        }
        Ok(())
    }
}

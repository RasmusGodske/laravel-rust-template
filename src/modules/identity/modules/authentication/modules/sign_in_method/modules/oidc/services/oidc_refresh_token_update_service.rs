use laravel::model::update;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcRefreshToken;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcRefreshTokenCreationService;

/// Every change to a refresh token kept.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenUpdateService;

impl OidcRefreshTokenUpdateService {
    /// The person signed in again through the provider, which gave a new token: it takes the place of the one kept, and the provider counts as just asked.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn replace(
        mut row: OidcRefreshToken,
        user_id: laravel::str::Uuid,
        token: &str,
    ) -> laravel::Result<()> {
        if OidcRefreshTokenCreationService::can_keep().refusal.is_some() {
            return Ok(());
        }
        update!(row {
            user_id,
            refresh_token_encrypted: token.to_owned(),
            checked_at: laravel::now(),
        })
        .await?;
        Ok(())
    }

    /// The provider still lets the person in: it was asked now, and a new token it gave replaces the old.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn mark_checked(
        mut row: OidcRefreshToken,
        new_token: Option<String>,
    ) -> laravel::Result<()> {
        match new_token {
            Some(token) => {
                update!(row {
                    refresh_token_encrypted: token,
                    checked_at: laravel::now(),
                })
                .await?;
            }
            None => {
                update!(row {
                    checked_at: laravel::now(),
                })
                .await?;
            }
        }
        Ok(())
    }

    /// Writes the saved tokens again, which encrypts them with the current key. Resumes after `after`; answers where to resume, or nothing at the end.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn reencrypt_from(
        after: Option<String>,
        limit: usize,
    ) -> laravel::Result<Option<String>> {
        let after = after.and_then(|position| position.parse::<laravel::str::Uuid>().ok());
        let query = OidcRefreshToken::query();
        let query = match after {
            Some(after) => query.filter(OidcRefreshToken::id.gt(after)),
            None => query,
        };
        let page = query
            .order_by(OidcRefreshToken::id.asc())
            .limit(limit as u64)
            .get()
            .await?;
        let last = page.last().map(|row| row.id);
        let full = page.len() == limit;
        for mut row in page {
            if row.refresh_token_encrypted.uses_previous_key() {
                let plain = row.refresh_token_encrypted.to_string();
                update!(row {
                    refresh_token_encrypted: plain
                })
                .await?;
            }
        }
        Ok(if full { last.map(|id| id.to_string()) } else { None })
    }
}

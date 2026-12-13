use laravel::model::create;
use laravel::str::Uuid;

use super::OidcSignInQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcSignIn;

/// The one place an OIDC link is made.
pub struct OidcSignInCreationService;

impl OidcSignInCreationService {
    /// Links a provider's user id to a user. A provider id can belong to one user only.
    pub async fn link(user_id: Uuid, provider: &str, subject: &str) -> laravel::Result<bool> {
        if OidcSignInQueryService::find(provider, subject).await?.is_some() {
            return Ok(false);
        }
        create!(OidcSignIn {
            user_id,
            provider,
            subject,
        })
        .await?;
        Ok(true)
    }
}

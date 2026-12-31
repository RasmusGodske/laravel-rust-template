use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcSignIn;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcRefreshTokenDeletionService;

/// The one place OIDC links are deleted.
pub struct OidcSignInDeletionService;

impl OidcSignInDeletionService {
    pub async fn forget(user_id: Uuid) -> laravel::Result<()> {
        OidcSignIn::query()
            .filter(OidcSignIn::user_id.eq(user_id))
            .delete()
            .await?;
        // The provider is not asked about a person who is forgotten.
        OidcRefreshTokenDeletionService::forget(user_id).await?;
        Ok(())
    }
}

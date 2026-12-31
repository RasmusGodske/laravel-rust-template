use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcRefreshToken;

/// The one place refresh tokens are deleted.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenDeletionService;

impl OidcRefreshTokenDeletionService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn delete(
        row: OidcRefreshToken,
    ) -> laravel::Result<()> {
        OidcRefreshToken::query()
            .filter(OidcRefreshToken::id.eq(row.id))
            .delete()
            .await?;
        Ok(())
    }

    /// Everything kept for a person: when they are forgotten, the provider is not asked about them again.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn forget(
        user_id: Uuid,
    ) -> laravel::Result<()> {
        OidcRefreshToken::query()
            .filter(OidcRefreshToken::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }

    /// Everything kept for a provider: when it is removed, nothing it gave is kept.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn forget_of_provider(
        provider: &str,
    ) -> laravel::Result<()> {
        OidcRefreshToken::query()
            .filter(OidcRefreshToken::provider.eq(provider.to_owned()))
            .delete()
            .await?;
        Ok(())
    }
}

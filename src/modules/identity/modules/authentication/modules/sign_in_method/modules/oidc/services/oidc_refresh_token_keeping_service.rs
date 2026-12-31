use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcRefreshTokenCreationService, OidcRefreshTokenQueryService, OidcRefreshTokenUpdateService,
};

/// Keeping what a provider gave at a sign-in so that it can be asked later whether the person may still sign in: the first token is created, a later one takes
/// its place.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenKeepingService;

impl OidcRefreshTokenKeepingService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn keep(
        user_id: Uuid,
        provider: &str,
        subject: &str,
        token: &str,
    ) -> laravel::Result<()> {
        match OidcRefreshTokenQueryService::find(provider, subject).await? {
            Some(row) => OidcRefreshTokenUpdateService::replace(row, user_id, token).await,
            None => OidcRefreshTokenCreationService::create(user_id, provider, subject, token).await,
        }
    }
}

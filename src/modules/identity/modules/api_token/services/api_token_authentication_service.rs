//! Turns a bearer secret into an actor, or nothing.

use super::{ApiTokenQueryService, ApiTokenUpdateService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::ServiceAccountIdentityService;
use crate::modules::identity::modules::user::UserIdentityService;

/// What authentication needs before an actor exists. It does not care who asks.
pub struct ApiTokenAuthenticationService;

impl ApiTokenAuthenticationService {
    /// A secret that is unknown, revoked or expired, or whose owner is disabled, gives no actor.
    pub async fn authenticate(secret: &str) -> laravel::Result<Option<Actor>> {
        let Some(token) = ApiTokenQueryService::find_by_secret(secret).await? else {
            return Ok(None);
        };
        if token.revoked_at.is_some() || token.expires_at <= laravel::now().into() {
            return Ok(None);
        }
        let actor = match (token.user_id, token.service_account_id) {
            (Some(user), None) => match UserIdentityService::find(user).await? {
                Some(identity) if !identity.disabled => Actor::api_token_of_user(token.id, user),
                _ => return Ok(None),
            },
            (None, Some(account)) if ServiceAccountIdentityService::is_enabled(account).await? => {
                Actor::api_token_of_service_account(token.id, account)
            }
            _ => return Ok(None),
        };
        ApiTokenUpdateService::touch(token).await?;
        Ok(Some(actor))
    }
}

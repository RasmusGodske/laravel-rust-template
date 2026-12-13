use super::{McpAppQueryService, McpAppUpdateService, OauthService};
use crate::modules::identity::modules::actor::{Actor, Performer, Principal};
use crate::modules::identity::modules::user::UserIdentityService;

pub struct McpAppAuthenticationService;

impl McpAppAuthenticationService {
    /// An access token of a live connection acts as the person who approved it, with the app as performer.
    /// A revoked or expired token, or one whose person is disabled, gives nothing.
    pub async fn authenticate(access_token: &str) -> laravel::Result<Option<Actor>> {
        let Some(app) = McpAppQueryService::by_access_hash(&OauthService::hash(access_token)).await? else {
            return Ok(None);
        };
        if app.revoked_at.is_some() || app.access_expires_at <= laravel::now().into() {
            return Ok(None);
        }
        match UserIdentityService::find(app.user_id).await? {
            Some(identity) if !identity.disabled => {}
            _ => return Ok(None),
        }
        let actor = Actor {
            principal: Principal::User(app.user_id),
            performer: Performer::McpApp(app.id),
        };
        McpAppUpdateService::touch(app).await?;
        Ok(Some(actor))
    }
}

//! Revoking, in one place: a session, a token, an MCP app, or everything a user has.

use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::ApiTokenDeletionOnBehalfService;
use crate::modules::identity::modules::authentication::data::RevocationError;
use crate::modules::identity::modules::authentication::services::{
    AuthenticationAuthorizationService, UserSessionQueryService, UserSessionUpdateService,
};
use crate::modules::mcp::modules::app::McpAppUpdateOnBehalfService;

pub struct UserSessionUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> UserSessionUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Revokes one session of the actor's own user (or any, for an admin). The next request with it fails.
    pub async fn revoke_session(&self, session_id: Uuid) -> Result<(), RevocationError> {
        let Some(row) = UserSessionQueryService::find(session_id).await? else {
            return Ok(());
        };
        if let Some(refusal) = AuthenticationAuthorizationService::may_revoke_this_session(self.actor, &row)
            .await
            .refusal
        {
            return Err(RevocationError::Refused(refusal));
        }
        UserSessionUpdateService::revoke(row).await?;
        Ok(())
    }

    /// Signs out the session this request holds.
    pub async fn sign_out(&self, session: &Session) -> Result<(), RevocationError> {
        if let Some(id) = UserSessionQueryService::current_id(session)
            && let Some(row) = UserSessionQueryService::find(id).await?
        {
            UserSessionUpdateService::revoke(row).await?;
        }
        session.invalidate()?;
        Ok(())
    }

    pub async fn revoke_token(&self, token_id: Uuid) -> Result<(), RevocationError> {
        Ok(ApiTokenDeletionOnBehalfService::new(self.actor)
            .revoke(token_id)
            .await?)
    }

    /// Revokes an MCP app: its next call is refused.
    pub async fn revoke_mcp_app(&self, app_id: Uuid) -> Result<(), RevocationError> {
        Ok(McpAppUpdateOnBehalfService::new(self.actor).revoke(app_id).await?)
    }

    /// Everything a user has: every session and every token. A disabled user's access stops with this.
    pub async fn revoke_everything_of_user(&self, user_id: Uuid) -> Result<(), RevocationError> {
        if let Some(refusal) =
            AuthenticationAuthorizationService::may_revoke_all_sessions_of_this_user(self.actor, user_id)
                .await
                .refusal
        {
            return Err(RevocationError::Refused(refusal));
        }
        UserSessionUpdateService::revoke_all_of_user(user_id).await?;
        ApiTokenDeletionOnBehalfService::new(self.actor)
            .revoke_all_of_user(user_id)
            .await?;
        McpAppUpdateOnBehalfService::new(self.actor)
            .revoke_all_of_user(user_id)
            .await?;
        Ok(())
    }
}

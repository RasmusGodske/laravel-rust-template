use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::data::ApiTokenError;
use crate::modules::identity::modules::api_token::services::{
    ApiTokenAuthorizationService, ApiTokenDeletionService, ApiTokenQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Revoking tokens for an actor: it asks the authorization service about this token, then calls the deletion service.
pub struct ApiTokenDeletionOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ApiTokenDeletionOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor revoke this token? Revoking has no rule about the token itself.
    pub async fn revoke_check(&self, id: Uuid) -> Result<ActionCheck, ApiTokenError> {
        let token = ApiTokenQueryService::find(id).await?.ok_or(ApiTokenError::NotFound)?;
        Ok(ApiTokenAuthorizationService::may_revoke_this_api_token(self.actor, &token).await)
    }

    /// May this actor revoke every token of this user?
    pub async fn revoke_all_of_user_check(&self, user_id: Uuid) -> ActionCheck {
        ApiTokenAuthorizationService::may_revoke_all_api_tokens_of_this_user(self.actor, user_id).await
    }

    pub async fn revoke(&self, id: Uuid) -> Result<(), ApiTokenError> {
        if let Some(refusal) = self.revoke_check(id).await?.refusal {
            return Err(ApiTokenError::Refused(refusal));
        }
        let token = ApiTokenQueryService::find(id).await?.ok_or(ApiTokenError::NotFound)?;
        ApiTokenDeletionService::revoke(self.actor, token).await?;
        Ok(())
    }

    /// Revokes every live token of a user, called by the authentication module's single revocation service. Returns how many.
    pub async fn revoke_all_of_user(&self, user_id: Uuid) -> Result<usize, ApiTokenError> {
        if let Some(refusal) = self.revoke_all_of_user_check(user_id).await.refusal {
            return Err(ApiTokenError::Refused(refusal));
        }
        let live = ApiTokenQueryService::live_of_user(user_id).await?;
        let count = live.len();
        for token in live {
            ApiTokenDeletionService::revoke(self.actor, token).await?;
        }
        Ok(count)
    }
}

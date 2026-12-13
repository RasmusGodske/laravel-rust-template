use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::data::{
    ApiTokenError, ApiTokenInput, ApiTokenRow, ApiTokenWithSecret,
};
use crate::modules::identity::modules::api_token::services::{ApiTokenAuthorizationService, ApiTokenCreationService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

const MAX_LIFETIME_DAYS: i64 = 365;

/// Making a token for an actor: it asks the authorization service, then calls the creation service.
pub struct ApiTokenCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ApiTokenCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor make tokens for themselves at all?
    pub fn create_for_self_any_check(&self) -> ActionCheck {
        ApiTokenAuthorizationService::may_create_any_api_token_for_self(self.actor)
    }

    /// May this actor make tokens for service accounts at all?
    pub async fn create_for_service_account_any_check(&self) -> ActionCheck {
        ApiTokenAuthorizationService::may_create_any_api_token_for_service_account(self.actor).await
    }

    /// Makes a token, and returns its secret, which is never readable again.
    pub async fn create(&self, input: ApiTokenInput) -> Result<ApiTokenWithSecret, ApiTokenError> {
        if !(1..=MAX_LIFETIME_DAYS).contains(&input.expires_in_days) {
            return Err(ApiTokenError::BadLifetime);
        }
        let (user_id, service_account_id) = match input.service_account_id {
            Some(account) => {
                if let Some(refusal) = self.create_for_service_account_any_check().await.refusal {
                    return Err(ApiTokenError::Refused(refusal));
                }
                (None, Some(account))
            }
            None => {
                if let Some(refusal) = self.create_for_self_any_check().refusal {
                    return Err(ApiTokenError::Refused(refusal));
                }
                (self.actor.user_id(), None)
            }
        };
        let (token, secret) = ApiTokenCreationService::create(
            self.actor,
            user_id,
            service_account_id,
            &input.name,
            input.expires_in_days,
        )
        .await?;
        Ok(ApiTokenWithSecret {
            token: ApiTokenRow::from_model(&token),
            secret,
        })
    }
}

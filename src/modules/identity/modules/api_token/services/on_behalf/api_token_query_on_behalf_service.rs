use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::data::{ApiTokenError, ApiTokenRow};
use crate::modules::identity::modules::api_token::services::{ApiTokenAuthorizationService, ApiTokenQueryService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading tokens for an actor: it asks the authorization service, then the query service, and returns data.
pub struct ApiTokenQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ApiTokenQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor list tokens of their own at all?
    pub fn list_own_any_check(&self) -> ActionCheck {
        ApiTokenAuthorizationService::may_list_any_own_api_token(self.actor)
    }

    pub async fn own_rows(&self) -> Result<Vec<ApiTokenRow>, ApiTokenError> {
        if let Some(refusal) = self.list_own_any_check().refusal {
            return Err(ApiTokenError::Refused(refusal));
        }
        let user_id = self.actor.user_id().ok_or(ApiTokenError::NotFound)?;
        Ok(ApiTokenQueryService::of_user(user_id)
            .await?
            .iter()
            .map(ApiTokenRow::from_model)
            .collect())
    }
}

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::{AuthorizeQuery, OauthClientRow, OauthError};
use crate::modules::mcp::modules::app::services::{McpAppAuthorizationService, OauthService};

/// Looking up the client a person is asked to approve.
pub(in crate::modules::mcp::modules::app) struct OauthClientQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> OauthClientQueryOnBehalfService<'a> {
    pub(in crate::modules::mcp::modules::app) fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The client of an authorization request. A request with an unregistered redirect, or without PKCE, is refused outright:
    /// never redirected to.
    pub(in crate::modules::mcp::modules::app) async fn for_consent(
        &self,
        query: &AuthorizeQuery,
    ) -> Result<OauthClientRow, OauthError> {
        if let Some(refusal) = McpAppAuthorizationService::may_approve_any_mcp_client(self.actor).refusal {
            return Err(OauthError::Refused(refusal));
        }
        if !(query.response_type == "code" && query.code_challenge_method == "S256" && !query.code_challenge.is_empty())
        {
            return Err(OauthError::BadRequest);
        }
        let client = OauthService::client_for(query.client_id, &query.redirect_uri)
            .await?
            .ok_or(OauthError::BadRequest)?;
        Ok(OauthClientRow::from_model(&client))
    }
}

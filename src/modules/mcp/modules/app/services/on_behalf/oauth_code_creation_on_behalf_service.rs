use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::{DecisionInput, OauthError};
use crate::modules::mcp::modules::app::services::{McpAppAuthorizationService, OauthService};

/// A person's decision on a client: approving issues a single-use code.
pub(in crate::modules::mcp::modules::app) struct OauthCodeCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> OauthCodeCreationOnBehalfService<'a> {
    pub(in crate::modules::mcp::modules::app) fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Where to send the client back to: with a code when the person approved, with an error when they refused.
    pub(in crate::modules::mcp::modules::app) async fn decide(
        &self,
        input: DecisionInput,
    ) -> Result<String, OauthError> {
        let client = OauthService::client_for(input.client_id, &input.redirect_uri)
            .await?
            .ok_or(OauthError::BadRequest)?;
        if let Some(refusal) = McpAppAuthorizationService::may_approve_any_mcp_client(self.actor).refusal {
            return Err(OauthError::Refused(refusal));
        }
        let user_id = self
            .actor
            .user_id()
            .ok_or_else(|| laravel::Error::msg("the approval check allows only a person"))?;
        let separator = if input.redirect_uri.contains('?') { '&' } else { '?' };
        let state = input
            .state
            .as_deref()
            .map(|state| format!("&state={}", percent_encode(state)))
            .unwrap_or_default();
        if !input.approve {
            return Ok(format!("{}{separator}error=access_denied{state}", input.redirect_uri));
        }
        let code = OauthService::issue_code(&client, user_id, &input.redirect_uri, &input.code_challenge).await?;
        Ok(format!("{}{separator}code={code}{state}", input.redirect_uri))
    }
}

fn percent_encode(value: &str) -> String {
    value
        .bytes()
        .map(|byte| {
            if byte.is_ascii_alphanumeric() || b"-._~".contains(&byte) {
                (byte as char).to_string()
            } else {
                format!("%{byte:02X}")
            }
        })
        .collect()
}

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::{OauthTokenOutcome, TokenRequest};
use crate::modules::mcp::modules::app::services::OauthService;

/// Handing out tokens, for an actor: trades (a client has no sign-in: nothing to authorize) a code or a refresh token.
pub(in crate::modules::mcp::modules::app) struct OauthTokenCreationOnBehalfService<'a> {
    _actor: &'a Actor,
}

impl<'a> OauthTokenCreationOnBehalfService<'a> {
    pub(in crate::modules::mcp::modules::app) fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    /// The token endpoint: a code with its PKCE verifier, or a refresh token.
    pub(in crate::modules::mcp::modules::app) async fn issue(
        &self,
        request: &TokenRequest,
    ) -> laravel::Result<OauthTokenOutcome> {
        let tokens = match request.grant_type.as_str() {
            "authorization_code" => match (&request.code, &request.code_verifier, &request.redirect_uri) {
                (Some(code), Some(verifier), Some(redirect)) => {
                    OauthService::exchange(code, verifier, request.client_id, redirect).await?
                }
                _ => None,
            },
            "refresh_token" => match &request.refresh_token {
                Some(refresh) => OauthService::refresh(refresh, request.client_id).await?,
                None => None,
            },
            _ => return Ok(OauthTokenOutcome::UnsupportedGrant),
        };
        Ok(tokens.map_or(OauthTokenOutcome::Refused, OauthTokenOutcome::Tokens))
    }
}

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::{AuthorizeQuery, OauthError};
use crate::modules::mcp::modules::app::services::on_behalf::OauthClientQueryOnBehalfService;
use crate::modules::mcp::modules::app::views::McpAppConsentViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The consent page: it composes the client's answer and decides nothing about who may approve.
pub(in crate::modules::mcp::modules::app) struct McpAppConsentDataView<'a> {
    actor: &'a Actor,
}

impl<'a> McpAppConsentDataView<'a> {
    pub(in crate::modules::mcp::modules::app) fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub(in crate::modules::mcp::modules::app) async fn view(
        &self,
        query: AuthorizeQuery,
    ) -> Result<McpAppConsentViewData, OauthError> {
        let client = OauthClientQueryOnBehalfService::new(self.actor)
            .for_consent(&query)
            .await?;
        Ok(McpAppConsentViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "mcp-app-mcp-app-consent-data-view-connect-an-app",
                &[],
            ))],
            client_name: client.name,
            client_id: client.id,
            redirect_uri: query.redirect_uri,
            state: query.state,
            code_challenge: query.code_challenge,
        })
    }
}

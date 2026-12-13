use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::ApiTokenQueryOnBehalfService;
use crate::modules::identity::modules::authentication::data::AuthenticationError;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionQueryOnBehalfService;
use crate::modules::identity::modules::authentication::views::AuthenticationSecurityViewData;
use crate::modules::mcp::modules::app::McpAppQueryOnBehalfService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// Personal security: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct AuthenticationSecurityDataView<'a> {
    actor: &'a Actor,
}

impl<'a> AuthenticationSecurityDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// `new_secret` is the secret of a token just made: shown once.
    pub async fn view(
        &self,
        session: &Session,
        new_secret: Option<String>,
    ) -> Result<AuthenticationSecurityViewData, AuthenticationError> {
        let sessions = UserSessionQueryOnBehalfService::new(self.actor).own(session).await?;
        let tokens = ApiTokenQueryOnBehalfService::new(self.actor).own_rows().await?;
        let mcp_apps = McpAppQueryOnBehalfService::new(self.actor).list_own().await?;
        Ok(AuthenticationSecurityViewData {
            breadcrumbs: vec![Breadcrumb::current("Security")],
            sessions,
            tokens,
            mcp_apps,
            new_secret,
        })
    }
}

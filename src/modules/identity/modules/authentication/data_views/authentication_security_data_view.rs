use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::ApiTokenQueryOnBehalfService;
use crate::modules::identity::modules::authentication::config::AuthenticationConfig;
use crate::modules::identity::modules::authentication::data::{AuthenticationError, StepUpAction};
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorQueryOnBehalfService, FactorRefusalReason, FactorStepUpQueryOnBehalfService,
};
use crate::modules::identity::modules::authentication::services::CurrentSessionQueryService;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionQueryOnBehalfService;
use crate::modules::identity::modules::authentication::views::AuthenticationSecurityViewData;
use crate::modules::mcp::modules::app::McpAppQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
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
        link_token: Option<String>,
    ) -> Result<AuthenticationSecurityViewData, AuthenticationError> {
        let sessions = UserSessionQueryOnBehalfService::new(self.actor).own(session).await?;
        let tokens = ApiTokenQueryOnBehalfService::new(self.actor).own_rows().await?;
        let mcp_apps = McpAppQueryOnBehalfService::new(self.actor).list_own().await?;
        let factor_query = FactorQueryOnBehalfService::new(self.actor);
        let factors = factor_query.own_rows().await.map_err(laravel::Error::from)?;
        let factor_activity = match self.actor.user_id() {
            Some(user_id) => factor_query
                .activity_of_user(user_id, 5)
                .await
                .map_err(laravel::Error::from)?,
            None => Vec::new(),
        };
        let change_factors_check = match CurrentSessionQueryService::of(session).await? {
            Some(current) => {
                FactorStepUpQueryOnBehalfService::new(self.actor)
                    .check(&current, StepUpAction::ChangeFactors)
                    .await?
            }
            None => ActionCheck::refused(FactorRefusalReason::VerifyFirst),
        };
        let config = laravel::config();
        let config = config.section::<AuthenticationConfig>();
        let sign_in_methods = ["password", "magic_link", "passkey", "oidc"]
            .into_iter()
            .filter(|method| config.method_enabled(method))
            .map(str::to_owned)
            .collect();
        Ok(AuthenticationSecurityViewData {
            sign_in_methods,
            factors,
            factor_activity,
            change_factors_check,
            link_token,
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-authentication-security-data-view-security",
                &[],
            ))],
            sessions,
            tokens,
            mcp_apps,
            new_secret,
        })
    }
}

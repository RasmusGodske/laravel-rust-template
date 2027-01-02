use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::ApiTokenQueryOnBehalfService;
use crate::modules::identity::modules::authentication::data::{AuthenticationError, StepUpAction};
use crate::modules::identity::modules::authentication::data::{
    AuthenticationSecurityLimits, AuthenticationSecurityLink, AuthenticationSecurityMethod,
};
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorQueryOnBehalfService, FactorRefusalReason, FactorStepUpQueryOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::identity::modules::authentication::role_handlers::web::security;
use crate::modules::identity::modules::authentication::services::CurrentSessionQueryService;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionQueryOnBehalfService;
use crate::modules::identity::modules::authentication::views::AuthenticationSecurityViewData;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::mcp::modules::app::McpAppQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// Personal security: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct AuthenticationSecurityDataView<'a> {
    actor: &'a Actor,
}

impl<'a> AuthenticationSecurityDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The translation key of a section's name, or none for an unknown section (and for the page of cards).
    fn section_title_key(section: &str) -> Option<&'static str> {
        Some(match section {
            "factors" => "identity-authentication-security-section-factors",
            "sessions" => "identity-authentication-security-section-sessions",
            "tokens" => "identity-authentication-security-section-tokens",
            "apps" => "identity-authentication-security-section-apps",
            _ => return None,
        })
    }

    /// `new_secret` is the secret of a token just made: shown once.
    pub async fn view(
        &self,
        session: &Session,
        new_secret: Option<String>,
        link_token: Option<String>,
        section: &str,
    ) -> Result<AuthenticationSecurityViewData, AuthenticationError> {
        let own_user = UserQueryOnBehalfService::new(self.actor).own_row().await.ok();
        // The person's id comes from their own row, asked through the on-behalf service: the view does not look at the actor.
        let own_user_id = own_user.as_ref().and_then(|user| Uuid::parse_str(&user.id).ok());
        let email = own_user.map(|user| user.email).unwrap_or_default();
        let sessions = UserSessionQueryOnBehalfService::new(self.actor).own(session).await?;
        let tokens = ApiTokenQueryOnBehalfService::new(self.actor).own_rows().await?;
        let mcp_apps = McpAppQueryOnBehalfService::new(self.actor).list_own().await?;
        let factor_query = FactorQueryOnBehalfService::new(self.actor);
        let factors = factor_query.own_rows().await.map_err(laravel::Error::from)?;
        let factor_activity = match own_user_id {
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
        let settings = SignInSettingQueryService::current().await?;
        let mut sign_in_methods = Vec::new();
        for registration in SignInRegistryQueryService::all()
            .into_iter()
            .filter(|registration| settings.method_shown(registration.key))
        {
            let setting = (registration.setting)();
            let links = match (registration.account_links, own_user_id) {
                (Some(account_links), Some(user_id)) => account_links(user_id)
                    .await?
                    .into_iter()
                    .map(|link| AuthenticationSecurityLink {
                        key: link.key,
                        label: link.label,
                        linked: link.linked,
                        path: link.path,
                    })
                    .collect(),
                _ => Vec::new(),
            };
            sign_in_methods.push(AuthenticationSecurityMethod {
                key: registration.key.to_owned(),
                label: setting.label,
                description: setting.description,
                links,
            });
        }
        let security_breadcrumb = Breadcrumb::link(
            &TranslationQueryService::text_now(
                "identity-authentication-authentication-security-data-view-security",
                &[],
            ),
            &RoutePathQueryService::of(security, ()).unwrap_or_default(),
        );
        let breadcrumbs = match Self::section_title_key(section) {
            Some(key) => vec![
                security_breadcrumb,
                Breadcrumb::current(&TranslationQueryService::text_now(key, &[])),
            ],
            None => vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-authentication-security-data-view-security",
                &[],
            ))],
        };
        Ok(AuthenticationSecurityViewData {
            section: section.to_owned(),
            limits: AuthenticationSecurityLimits::current(),
            email,
            sign_in_methods,
            factors,
            factor_activity,
            change_factors_check,
            link_token,
            breadcrumbs,
            sessions,
            tokens,
            mcp_apps,
            new_secret,
        })
    }
}

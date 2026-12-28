use crate::modules::app_setting::{AppSettingQueryOnBehalfService, AppSettingRow};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderConfig, OidcProviderRecordError, OidcProviderRow,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::show;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcGoStraightDeclarationService, OidcProviderQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Reading providers for an actor, to show them: it asks the authorization service, then the query service, and returns data. A secret is never in it.
pub struct OidcProviderQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> OidcProviderQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor see the providers at all?
    pub async fn list_any_check(&self) -> ActionCheck {
        OidcAuthorizationService::may_list_any_oidc_provider(self.actor).await
    }

    fn row_of(provider: &OidcProviderConfig) -> laravel::Result<OidcProviderRow> {
        Ok(OidcProviderRow {
            key: provider.key.clone(),
            label: provider.label.clone(),
            issuer: provider.issuer.clone(),
            client_id: provider.client_id.clone(),
            secret_is_set: !provider.client_secret.is_empty(),
            groups_claim: provider.groups_claim.clone(),
            admin_group: provider.admin_group.clone(),
            email_domains: provider.email_domains.join(","),
            active: provider.active,
            in_use: provider.is_in_use(),
            source: provider.source.name().to_owned(),
            overridden: provider.overridden,
            open_path: RoutePathQueryService::of(show, provider.key.clone())?,
        })
    }

    /// Every provider, the deployment's greyed first, then the added ones; an added one whose key the deployment sets too is marked overridden.
    pub async fn rows(&self) -> Result<Vec<OidcProviderRow>, OidcProviderRecordError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        let mut rows = Vec::new();
        for provider in OidcProviderQueryService::all().await? {
            rows.push(Self::row_of(&provider)?);
        }
        Ok(rows)
    }

    /// One provider by its key (the deployment's when both have it).
    pub async fn row(&self, key: &str) -> Result<OidcProviderRow, OidcProviderRecordError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        let provider = OidcProviderQueryService::find(key)
            .await?
            .ok_or(OidcProviderRecordError::NotFound)?;
        Ok(Self::row_of(&provider)?)
    }

    /// The setting that is about OpenID Connect as a whole: whether the sign-in page goes straight to the provider.
    pub async fn go_straight_row(&self) -> Result<AppSettingRow, OidcProviderRecordError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        let mut rows = AppSettingQueryOnBehalfService::new(self.actor)
            .rows(&[OidcGoStraightDeclarationService::NAME])
            .await?;
        rows.pop().ok_or(OidcProviderRecordError::NotFound)
    }
}

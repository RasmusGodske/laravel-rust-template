use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcEnvironmentProviders;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderButton, OidcProviderConfig, OidcProviderSource,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcProvider;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::{
    fake_choose, redirect,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcFakeProviderService;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Every read of the providers: the deployment's, from the environment, and the rows administrators added, merged by key. If both have a key, the deployment's
/// wins and the row is kept in the list, marked overridden, so it is not hidden silently.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderQueryService;

impl OidcProviderQueryService {
    fn from_deployment() -> Vec<OidcProviderConfig> {
        laravel::config()
            .section::<OidcEnvironmentProviders>()
            .providers
            .clone()
    }

    /// Whether the deployment sets a provider with this key: then no page changes, removes or adds it.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn is_set_by_deployment(
        key: &str,
    ) -> bool {
        Self::from_deployment().iter().any(|provider| provider.key == key)
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn from_row(
        row: &OidcProvider,
        overridden: bool,
    ) -> OidcProviderConfig {
        OidcProviderConfig {
            key: row.key.clone(),
            label: row.label.clone(),
            issuer: row.issuer.trim_end_matches('/').to_owned(),
            client_id: row.client_id.clone(),
            client_secret: row.client_secret_encrypted.to_string(),
            groups_claim: row.groups_claim.clone(),
            admin_group: row.admin_group.clone(),
            email_domains: row
                .email_domains
                .split(',')
                .map(str::trim)
                .filter(|domain| !domain.is_empty())
                .map(str::to_owned)
                .collect(),
            active: row.active,
            trust_email: false,
            source: OidcProviderSource::Saved,
            overridden,
        }
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn saved_rows()
    -> laravel::Result<Vec<OidcProvider>> {
        OidcProvider::query().order_by(OidcProvider::label.asc()).get().await
    }

    /// Every provider, the deployment's first, then the added rows (each marked overridden when the deployment sets its key too).
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn all()
    -> laravel::Result<Vec<OidcProviderConfig>> {
        let mut all = Self::from_deployment();
        let taken: Vec<String> = all.iter().map(|provider| provider.key.clone()).collect();
        for row in Self::saved_rows().await? {
            let overridden = taken.contains(&row.key);
            all.push(Self::from_row(&row, overridden));
        }
        Ok(all)
    }

    /// The providers the sign-in uses: switched on, not overridden, and with an address, a client id and a secret.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn active()
    -> laravel::Result<Vec<OidcProviderConfig>> {
        Ok(Self::all()
            .await?
            .into_iter()
            .filter(OidcProviderConfig::is_in_use)
            .collect())
    }

    /// The provider in use that owns this email domain, if any: the deployment's first. One domain belongs to at most one provider, so there is at most one.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn owner_of_domain(
        domain: &str,
    ) -> laravel::Result<Option<OidcProviderConfig>> {
        Ok(Self::active()
            .await?
            .into_iter()
            .find(|provider| provider.email_domains.iter().any(|owned| owned == domain)))
    }

    /// The key of another provider (any source, in use or not) that already owns one of these domains, if there is one.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn another_owner_of_any(
        key: &str,
        domains: &[String],
    ) -> laravel::Result<Option<String>> {
        Ok(Self::all()
            .await?
            .into_iter()
            .filter(|provider| provider.key != key && !provider.overridden)
            .find(|provider| provider.email_domains.iter().any(|owned| domains.contains(owned)))
            .map(|provider| provider.key))
    }

    /// Whether this provider is the last active one and nothing else lets people sign in. Switching it off or removing it would lock everyone out.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn is_the_last_way_in(
        key: &str,
    ) -> laravel::Result<bool> {
        let active = Self::active().await?;
        if active.len() != 1 || active[0].key != key {
            return Ok(false);
        }
        // Whether anyone would still sign in without OpenID Connect is the sign-in settings' answer, not this module's.
        Ok(!SignInSettingQueryService::current()
            .await?
            .would_anyone_sign_in_without("oidc"))
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn find_active(
        key: &str,
    ) -> laravel::Result<Option<OidcProviderConfig>> {
        Ok(Self::active().await?.into_iter().find(|provider| provider.key == key))
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn find(
        key: &str,
    ) -> laravel::Result<Option<OidcProviderConfig>> {
        Ok(Self::all()
            .await?
            .into_iter()
            .find(|provider| provider.key == key && !provider.overridden))
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn find_row(
        key: &str,
    ) -> laravel::Result<Option<OidcProvider>> {
        OidcProvider::query()
            .filter(OidcProvider::key.eq(key.to_owned()))
            .first()
            .await
    }

    /// A button for each provider that can be used: what the sign-in page and "go straight" are made of (the fake provider is not one).
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn provider_buttons()
    -> laravel::Result<Vec<OidcProviderButton>> {
        let mut buttons = Vec::new();
        for provider in Self::active().await? {
            buttons.push(OidcProviderButton {
                label: provider.label.clone(),
                href: RoutePathQueryService::of(redirect, provider.key.clone())?,
            });
        }
        Ok(buttons)
    }

    /// The sign-in page's buttons: those of the providers, plus the fake provider wherever the app is not in production.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn buttons()
    -> laravel::Result<Vec<OidcProviderButton>> {
        let mut buttons = Self::provider_buttons().await?;
        if OidcFakeProviderService::available() {
            buttons.push(OidcProviderButton {
                label: OidcFakeProviderService::label(),
                href: RoutePathQueryService::of(fake_choose, ())?,
            });
        }
        Ok(buttons)
    }

    /// How many saved secrets are encrypted with a previous key.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn count_on_previous_key()
    -> laravel::Result<u64> {
        Ok(Self::saved_rows()
            .await?
            .iter()
            .filter(|row| row.client_secret_encrypted.uses_previous_key())
            .count() as u64)
    }
}

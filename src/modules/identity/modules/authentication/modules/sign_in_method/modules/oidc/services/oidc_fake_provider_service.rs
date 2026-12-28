//! The fake OIDC provider for development and tests: it signs you in as a chosen user, with no outside service.
//! It exists only where the app does not run in production. A machine may name it and give it email domains (`OIDC_FAKE_NAME`, `OIDC_FAKE_EMAIL_DOMAINS`), so that
//! the whole way through (an address, a provider, back in) can be tried with no outside provider.

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcEnvironmentProviders;

pub struct OidcFakeProviderService;

impl OidcFakeProviderService {
    pub const PROVIDER: &'static str = "dev";

    pub fn available() -> bool {
        !laravel::config().app.env.is_production()
    }

    /// What its button says: the name the machine gave it, or `dev`.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn label()
    -> String {
        laravel::config()
            .section::<OidcEnvironmentProviders>()
            .fake_name
            .clone()
            .unwrap_or_else(|| Self::PROVIDER.to_owned())
    }

    /// Whether the machine has set it up (a name or domains), so that it counts as a provider for the sign-in page.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn is_set_up()
    -> bool {
        let config = laravel::config();
        let environment = config.section::<OidcEnvironmentProviders>();
        Self::available() && (environment.fake_name.is_some() || !environment.fake_domains.is_empty())
    }

    /// Whether it owns any email domain.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn owns_any_domain()
    -> bool {
        let config = laravel::config();
        Self::available() && !config.section::<OidcEnvironmentProviders>().fake_domains.is_empty()
    }

    /// Whether it owns this email domain.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn owns_domain(
        domain: &str,
    ) -> bool {
        Self::available()
            && laravel::config()
                .section::<OidcEnvironmentProviders>()
                .fake_domains
                .iter()
                .any(|owned| owned == domain)
    }
}

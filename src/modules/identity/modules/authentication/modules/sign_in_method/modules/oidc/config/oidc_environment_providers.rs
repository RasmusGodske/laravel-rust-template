use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderConfig;

/// The providers the deployment sets, read once at start by `OidcEnvironmentProviderService`: never written to the database.
#[derive(Clone, Debug, Default)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcEnvironmentProviders
{
    pub providers: Vec<OidcProviderConfig>,
    /// What the development provider is called on the page, when the deployment says (`OIDC_FAKE_NAME`).
    pub fake_name: Option<String>,
    /// The email domains the development provider owns, so that a whole way through (an address, a provider, back in) can be tried on a machine with no outside
    /// provider (`OIDC_FAKE_EMAIL_DOMAINS`).
    pub fake_domains: Vec<String>,
}

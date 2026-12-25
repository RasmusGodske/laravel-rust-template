use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderConfig;

/// The providers the deployment sets, read once at start by `OidcEnvironmentProviderService`: never written to the database.
#[derive(Clone, Debug, Default)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcEnvironmentProviders
{
    pub providers: Vec<OidcProviderConfig>,
}

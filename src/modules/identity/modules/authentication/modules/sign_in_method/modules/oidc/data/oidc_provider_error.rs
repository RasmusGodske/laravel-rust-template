/// Why the provider's answer did not make a sign-in. The words are for the log and the tests: they never hold a secret, a token or a code.
#[derive(Debug)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcProviderError
{
    /// The provider is not set up (no issuer, client id or secret).
    NotConfigured,
    /// The person refused at the provider, or the provider sent the person back without a code.
    Denied,
    /// The provider could not be reached, or its answer cannot be trusted.
    Failed(String),
}

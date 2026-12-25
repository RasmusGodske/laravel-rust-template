/// Where a provider is set: the deployment's environment (read-only), or a row an administrator added.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcProviderSource
{
    Deployment,
    Saved,
}

impl OidcProviderSource {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) const fn name(
        self,
    ) -> &'static str {
        match self {
            Self::Deployment => "deployment",
            Self::Saved => "saved",
        }
    }
}

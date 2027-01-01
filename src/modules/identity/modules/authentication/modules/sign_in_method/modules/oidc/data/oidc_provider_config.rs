use std::fmt;

use super::OidcProviderSource;

/// A provider as the flow needs it: who it is, where it is, the client this service is there, and what it says of groups. The secret is in it, so it is
/// never printed.
#[derive(Clone)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderConfig
{
    /// The short key the deployment or the administrator chose (`authentik`): what the link between a person and the provider hangs on. Never renamed.
    pub key: String,
    /// The button's label.
    pub label: String,
    pub issuer: String,
    pub client_id: String,
    pub client_secret: String,
    pub groups_claim: String,
    /// The group whose members are admins at every sign-in; empty: the provider makes no one an admin.
    pub admin_group: String,
    /// The email domains this provider owns: an address on one goes straight to it. One domain belongs to at most one provider.
    pub email_domains: Vec<String>,
    /// Whether the provider is switched on: an inactive provider is kept and listed, and has no button.
    pub active: bool,
    /// Whether the provider is the authority for its people's addresses (a sign-in the company runs): its word that an address is theirs is taken even when its
    /// `email_verified` claim does not say so (a provider whose stock mapping always says `false`). Off unless the deployment says so.
    pub trust_email: bool,
    pub source: OidcProviderSource,
    /// A row an administrator added whose key the deployment sets too: the deployment's wins, and this one is shown as overridden.
    pub overridden: bool,
}

impl fmt::Debug for OidcProviderConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("OidcProviderConfig")
            .field("key", &self.key)
            .field("issuer", &self.issuer)
            .field("client_secret", &"…")
            .finish_non_exhaustive()
    }
}

impl OidcProviderConfig {
    /// Whether the sign-in page uses the provider: it is active, the deployment does not override it, and it has what it needs.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn is_in_use(
        &self,
    ) -> bool {
        self.active && !self.overridden && self.is_complete()
    }

    /// Whether the provider has what it needs to be used: an address, a client id and a secret.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn is_complete(
        &self,
    ) -> bool {
        !self.issuer.is_empty() && !self.client_id.is_empty() && !self.client_secret.is_empty()
    }

    /// Whether a key is one a provider may have: lowercase words joined with underscores, starting with a letter.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn is_valid_key(
        key: &str,
    ) -> bool {
        let mut chars = key.chars();
        key.len() <= 32
            && chars.next().is_some_and(|first| first.is_ascii_lowercase())
            && chars.all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_')
    }
}

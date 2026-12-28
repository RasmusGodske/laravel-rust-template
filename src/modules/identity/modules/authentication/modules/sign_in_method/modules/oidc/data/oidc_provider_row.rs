use serde::Serialize;
use ts_rs::TS;

/// One provider as a page shows it. The secret is never in it, only whether it is set.
#[derive(Clone, Debug, Serialize, TS)]
pub struct OidcProviderRow {
    pub key: String,
    pub label: String,
    pub issuer: String,
    pub client_id: String,
    pub secret_is_set: bool,
    pub groups_claim: String,
    pub admin_group: String,
    /// The email domains it owns, comma separated.
    pub email_domains: String,
    /// The flag an admin or the deployment set.
    pub active: bool,
    /// Whether the sign-in page uses it: active, not overridden by the deployment, and with an address, a client id and a secret.
    pub in_use: bool,
    /// `deployment` (greyed, cannot be changed here) or `saved`.
    pub source: String,
    /// A saved row whose key the deployment also sets: the deployment's wins.
    pub overridden: bool,
    /// Where the provider's page is.
    pub open_path: String,
}

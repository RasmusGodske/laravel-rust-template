use serde::Serialize;
use ts_rs::TS;

use super::AuthenticationSecurityLink;

/// A way to sign in that is on, as the Security page lists it: what the method says of itself, in a person's words.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticationSecurityMethod {
    pub key: String,
    pub label: String,
    pub description: String,
    /// What the person can connect to their account through this way, and what is connected: empty for a way that has nothing to connect.
    pub links: Vec<AuthenticationSecurityLink>,
}

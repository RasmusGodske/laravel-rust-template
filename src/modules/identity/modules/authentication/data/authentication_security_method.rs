use serde::Serialize;
use ts_rs::TS;

/// A way to sign in that is on, as the Security page lists it: what the method says of itself, in a person's words.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticationSecurityMethod {
    pub key: String,
    pub label: String,
    pub description: String,
}

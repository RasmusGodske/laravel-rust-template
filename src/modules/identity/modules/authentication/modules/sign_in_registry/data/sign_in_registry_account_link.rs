use serde::Serialize;
use ts_rs::TS;

/// One thing a signed-in person can connect to their account through a sign-in method (a company login), as the method says it: what it is called, whether it is
/// connected already, and where pressing "Connect" goes (a `POST`).
#[derive(Clone, Debug, Serialize, TS)]
pub struct SignInRegistryAccountLink {
    pub key: String,
    pub label: String,
    pub linked: bool,
    pub path: String,
}

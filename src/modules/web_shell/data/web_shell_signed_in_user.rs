use serde::Serialize;
use ts_rs::TS;

/// The person in the user menu. The name is read for display and never copied into a log.
#[derive(Clone, Debug, Serialize, TS)]
pub struct WebShellSignedInUser {
    pub name: String,
    pub email: String,
    /// Whether the menu offers the way to the administration: the user module's authorization says so.
    pub shows_admin: bool,
}

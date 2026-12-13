use serde::Serialize;
use ts_rs::TS;

use super::AuthenticationSignInMethodKind;
use crate::modules::identity::modules::authentication::models::UserSession;

/// One signed-in device.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticationSessionRow {
    pub id: String,
    pub method: AuthenticationSignInMethodKind,
    pub last_seen_at: String,
    pub current: bool,
}

impl AuthenticationSessionRow {
    /// None for a session whose method this version does not know: it is not shown rather than shown wrongly.
    pub(in crate::modules::identity::modules::authentication) fn from_model(
        row: &UserSession,
        current: Option<&str>,
    ) -> Option<Self> {
        Some(Self {
            id: row.id.to_string(),
            method: AuthenticationSignInMethodKind::parse(&row.method)?,
            last_seen_at: row.last_seen_at.to_string(),
            current: current == Some(row.id.to_string().as_str()),
        })
    }
}

use serde::Serialize;
use ts_rs::TS;

use crate::modules::identity::modules::api_token::models::ApiToken;

/// One token in a list. It never holds the secret.
#[derive(Clone, Debug, Serialize, TS)]
pub struct ApiTokenRow {
    pub id: String,
    pub name: String,
    pub expires_at: String,
    pub revoked: bool,
    pub created_at: String,
    pub last_used_at: Option<String>,
}

impl ApiTokenRow {
    pub(in crate::modules::identity::modules::api_token) fn from_model(token: &ApiToken) -> Self {
        Self {
            id: token.id.to_string(),
            name: token.name.clone(),
            expires_at: token.expires_at.to_string(),
            revoked: token.revoked_at.is_some(),
            created_at: token.created_at.to_string(),
            last_used_at: token.last_used_at.as_ref().map(ToString::to_string),
        }
    }
}

use serde::Serialize;
use ts_rs::TS;

use crate::modules::identity::modules::service_account::models::ServiceAccount;

/// One service account in a list.
#[derive(Clone, Debug, Serialize, TS)]
pub struct ServiceAccountRow {
    pub id: String,
    pub name: String,
    pub disabled: bool,
}

impl ServiceAccountRow {
    pub(in crate::modules::identity::modules::service_account) fn from_model(account: &ServiceAccount) -> Self {
        Self {
            id: account.id.to_string(),
            name: account.name.clone(),
            disabled: account.disabled_at.is_some(),
        }
    }
}

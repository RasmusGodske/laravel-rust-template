use serde::Serialize;
use ts_rs::TS;

use super::FactorKind;
use crate::modules::identity::modules::authentication::modules::factor::models::Factor;

/// One factor as the person sees it in the list.
#[derive(Clone, Debug, Serialize, TS)]
pub struct FactorRow {
    pub id: String,
    pub kind: FactorKind,
    pub name: String,
    pub added_at: String,
    pub last_used_at: Option<String>,
}

impl FactorRow {
    /// None for a factor whose kind this version does not know: it is not shown rather than shown wrongly.
    pub(in crate::modules::identity::modules::authentication::modules::factor) fn from_model(
        factor: &Factor,
    ) -> Option<Self> {
        Some(Self {
            id: factor.id.to_string(),
            kind: FactorKind::parse(&factor.kind)?,
            name: factor.name.clone(),
            added_at: factor.created_at.to_string(),
            last_used_at: factor.last_used_at.as_ref().map(ToString::to_string),
        })
    }
}

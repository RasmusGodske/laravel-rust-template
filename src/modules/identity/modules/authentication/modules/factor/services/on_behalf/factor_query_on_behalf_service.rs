use laravel::str::Uuid;

use super::super::{FactorAuthorizationService, FactorQueryService, FactorUseQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::{
    FactorActivityRow, FactorError, FactorKind, FactorRow,
};
use crate::modules::identity::modules::authentication::modules::factor::models::FactorChange;

/// Reading factors for an actor: a person their own, an admin anyone's.
pub struct FactorQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> FactorQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The actor's own factors, not retired.
    pub async fn own_rows(&self) -> Result<Vec<FactorRow>, FactorError> {
        let Some(user_id) = self.actor.user_id() else {
            return Ok(Vec::new());
        };
        self.rows_of_user(user_id).await
    }

    /// One person's factors, not retired: their own, or anyone's for an admin.
    pub async fn rows_of_user(&self, user_id: Uuid) -> Result<Vec<FactorRow>, FactorError> {
        if let Some(refusal) = FactorAuthorizationService::may_see_factors_of_this_user(self.actor, user_id)
            .await
            .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        Ok(FactorQueryService::active_of_user(user_id)
            .await?
            .iter()
            .filter_map(FactorRow::from_model)
            .collect())
    }

    /// The kinds this person can use, for a page that offers them.
    pub async fn own_kinds(&self) -> Result<Vec<FactorKind>, FactorError> {
        Ok(self.own_rows().await?.into_iter().map(|row| row.kind).collect())
    }

    /// Recent security activity of one person (uses, failures, changes), newest first.
    pub async fn activity_of_user(&self, user_id: Uuid, limit: usize) -> Result<Vec<FactorActivityRow>, FactorError> {
        if let Some(refusal) = FactorAuthorizationService::may_see_factors_of_this_user(self.actor, user_id)
            .await
            .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        let mut rows = FactorUseQueryService::latest_of_user(user_id, limit)
            .await?
            .into_iter()
            .map(|one| {
                (
                    one.created_at,
                    FactorActivityRow {
                        at: one.created_at.to_string(),
                        what: if one.outcome == "succeeded" { "used" } else { "failed" }.to_owned(),
                        kind: one.kind,
                        by_someone_else: false,
                    },
                )
            })
            .collect::<Vec<_>>();
        let changes: Vec<FactorChange> = FactorChange::query()
            .filter(FactorChange::user_id.eq(user_id))
            .order_by(FactorChange::created_at.desc())
            .limit(limit as u64)
            .get()
            .await?;
        rows.extend(changes.into_iter().map(|change| {
            (
                change.created_at,
                FactorActivityRow {
                    at: change.created_at.to_string(),
                    what: change.change.clone(),
                    kind: change.kind.clone(),
                    by_someone_else: change.changed_by_user_id.is_some_and(|by| by != user_id),
                },
            )
        }));
        rows.sort_by_key(|row| std::cmp::Reverse(row.0));
        Ok(rows.into_iter().take(limit).map(|(_, row)| row).collect())
    }
}

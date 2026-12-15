use laravel::model::update;
use laravel::str::Uuid;

use super::{FactorChangeCreationService, FactorQueryService};
use crate::modules::identity::modules::authentication::modules::factor::data::{FactorKind, FactorRetirementHook};
use crate::modules::identity::modules::authentication::modules::factor::models::Factor;

/// Every change to a factor: used, renamed, retired.
pub struct FactorUpdateService;

impl FactorUpdateService {
    pub async fn touch_used(factor_id: Uuid) -> laravel::Result<()> {
        if let Some(mut factor) = Factor::find(factor_id).await? {
            update!(factor {
                last_used_at: Some(laravel::now().into()) as Option<laravel::time::Timestamp>
            })
            .await?;
        }
        Ok(())
    }

    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn rename(
        mut factor: Factor,
        name: &str,
        by: Uuid,
    ) -> laravel::Result<()> {
        let name = name.trim().chars().take(60).collect::<String>();
        update!(factor { name }).await?;
        if let Some(kind) = FactorKind::parse(&factor.kind) {
            FactorChangeCreationService::record(factor.user_id, Some(factor.id), kind, "renamed", Some(by)).await?;
        }
        Ok(())
    }

    /// Retires one factor. `change` says why: `retired` by its owner, `reset` by an admin.
    pub async fn retire(mut factor: Factor, change: &str, by: Uuid) -> laravel::Result<()> {
        if factor.retired_at.is_some() {
            return Ok(());
        }
        update!(factor {
            retired_at: Some(laravel::now().into()) as Option<laravel::time::Timestamp>
        })
        .await?;
        if let Some(kind) = FactorKind::parse(&factor.kind) {
            FactorChangeCreationService::record(factor.user_id, Some(factor.id), kind, change, Some(by)).await?;
            for hook in inventory::iter::<FactorRetirementHook>
                .into_iter()
                .filter(|hook| hook.kind == kind)
            {
                (hook.on_retired)(factor.id).await?;
            }
        }
        Ok(())
    }

    /// Retires every factor of a user. Returns how many were retired.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn retire_all_of_user(
        user_id: Uuid,
        change: &str,
        by: Uuid,
    ) -> laravel::Result<usize> {
        let factors = FactorQueryService::active_of_user(user_id).await?;
        let count = factors.len();
        for factor in factors {
            Self::retire(factor, change, by).await?;
        }
        Ok(count)
    }
}

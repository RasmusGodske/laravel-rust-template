use laravel::str::Uuid;

use super::super::{FactorAuthorizationService, FactorQueryService, FactorUpdateService};
use super::FactorStepUpQueryOnBehalfService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorError;
use crate::modules::identity::modules::authentication::{CurrentSession, StepUpAction};

/// A person renaming or removing one of their own factors. Both ask them to verify first.
pub struct FactorUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> FactorUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn rename(&self, session: &CurrentSession, factor_id: Uuid, name: &str) -> Result<(), FactorError> {
        let (user_id, factor) = self.own_factor(session, factor_id).await?;
        FactorUpdateService::rename(factor, name, user_id).await?;
        Ok(())
    }

    /// Removes (retires) one of the person's own factors.
    pub async fn retire_own(&self, session: &CurrentSession, factor_id: Uuid) -> Result<(), FactorError> {
        let (user_id, factor) = self.own_factor(session, factor_id).await?;
        FactorUpdateService::retire(factor, "retired", user_id).await?;
        Ok(())
    }

    async fn own_factor(
        &self,
        session: &CurrentSession,
        factor_id: Uuid,
    ) -> Result<
        (
            Uuid,
            crate::modules::identity::modules::authentication::modules::factor::models::Factor,
        ),
        FactorError,
    > {
        if let Some(refusal) = FactorAuthorizationService::may_manage_any_own_factor(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        let user_id = self.actor.user_id().ok_or(FactorError::NotFound)?;
        let Some(factor) = FactorQueryService::find(factor_id).await? else {
            return Err(FactorError::NotFound);
        };
        if factor.user_id != user_id || factor.retired_at.is_some() {
            return Err(FactorError::NotFound);
        }
        if let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
            .check(session, StepUpAction::ChangeFactors)
            .await?
            .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        Ok((user_id, factor))
    }
}

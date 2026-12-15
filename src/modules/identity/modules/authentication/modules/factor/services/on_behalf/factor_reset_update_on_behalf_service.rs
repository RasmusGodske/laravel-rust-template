use laravel::str::Uuid;

use super::super::{FactorAuthorizationService, FactorResetUpdateService};
use super::FactorStepUpQueryOnBehalfService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::{FactorError, FactorsResetOutcome};
use crate::modules::identity::modules::authentication::{CurrentSession, StepUpAction};

/// An admin resetting a person's factors: one, some or all. The admin must have verified it is them recently.
pub struct FactorResetUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> FactorResetUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Retires the named factors of `user_id` (all of them when none is named), ends their sessions and tells them by email.
    pub async fn reset(
        &self,
        session: &CurrentSession,
        user_id: Uuid,
        factor_ids: &[Uuid],
    ) -> Result<FactorsResetOutcome, FactorError> {
        if let Some(refusal) = FactorAuthorizationService::may_reset_any_factor(self.actor)
            .await
            .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        if let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
            .check(session, StepUpAction::ResetFactors)
            .await?
            .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        Ok(FactorResetUpdateService::reset(Some(self.actor), user_id, factor_ids, self.actor.user_id()).await?)
    }
}

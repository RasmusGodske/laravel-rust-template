use laravel::str::Uuid;

use super::super::{EmailCodeAuthorizationService, EmailCodeChallengeCreationService, EmailCodeChallengeUpdateService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodePurpose;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorKind, FactorQueryService, FactorRefusalReason, FactorUseCreationService,
    FactorUseQueryService,
};

/// Using email codes as a factor: a fresh code is sent, then the typed one is checked.
pub struct EmailCodeVerifyUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> EmailCodeVerifyUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Sends a fresh code, if the person set email codes up. The caller answers the same either way.
    pub async fn challenge(&self, _ctx: &FactorContext) -> Result<(), FactorError> {
        let user_id = self.user()?;
        if FactorUseQueryService::locked(user_id).await?
            || FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode)
                .await?
                .is_none()
        {
            return Ok(());
        }
        EmailCodeChallengeCreationService::send(user_id, EmailCodePurpose::Verify).await?;
        Ok(())
    }

    /// Whether the typed code proves it is them. The use, or the failed try, is written down.
    pub async fn verify(&self, ctx: &FactorContext, code: &str) -> Result<bool, FactorError> {
        let user_id = self.user()?;
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        let factor_id = FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode).await?;
        let proven = match factor_id {
            Some(_) => EmailCodeChallengeUpdateService::consume(user_id, EmailCodePurpose::Verify, code).await?,
            None => false,
        };
        match (proven, factor_id) {
            (true, Some(factor_id)) => {
                FactorUseCreationService::succeeded(
                    user_id,
                    factor_id,
                    FactorKind::EmailCode,
                    ctx.attempt_id,
                    ctx.session_id,
                    ctx.ip.clone(),
                )
                .await?;
                Ok(true)
            }
            _ => {
                FactorUseCreationService::failed(
                    user_id,
                    factor_id,
                    FactorKind::EmailCode,
                    ctx.attempt_id,
                    ctx.session_id,
                    ctx.ip.clone(),
                )
                .await?;
                Ok(false)
            }
        }
    }

    fn user(&self) -> Result<Uuid, FactorError> {
        if let Some(refusal) = EmailCodeAuthorizationService::may_use_any_email_code(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        self.actor.user_id().ok_or(FactorError::NotFound)
    }
}

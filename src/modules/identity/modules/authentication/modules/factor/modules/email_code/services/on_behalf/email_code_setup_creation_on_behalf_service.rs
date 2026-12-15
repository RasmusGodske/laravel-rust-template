use laravel::str::Uuid;

use super::super::{EmailCodeAuthorizationService, EmailCodeChallengeCreationService, EmailCodeChallengeUpdateService};
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodePurpose;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorCreationService, FactorError, FactorKind, FactorQueryService, FactorStepUpQueryOnBehalfService,
    FactorUseCreationService, FactorUseQueryService, FactorRefusalReason,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{CurrentSession, StepUpAction};

/// Setting up email codes: a code is sent to the person's address, and typing it back proves the inbox.
pub struct EmailCodeSetupCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> EmailCodeSetupCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Sends the code that proves the inbox.
    pub async fn begin(&self) -> Result<(), FactorError> {
        let user_id = self.user()?;
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        EmailCodeChallengeCreationService::send(user_id, EmailCodePurpose::Setup).await?;
        Ok(())
    }

    /// Checks the code and sets the factor up. With a `session` the person is signed in and must have verified recently;
    /// without one it is the sign-in set-up path and the caller has checked the person has no factor.
    pub async fn confirm(
        &self,
        session: Option<&CurrentSession>,
        ctx: &FactorContext,
        code: &str,
    ) -> Result<Uuid, FactorError> {
        let user_id = self.user()?;
        if let Some(session) = session
            && let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
                .check(session, StepUpAction::ChangeFactors)
                .await?
                .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        if !EmailCodeChallengeUpdateService::consume(user_id, EmailCodePurpose::Setup, code).await? {
            FactorUseCreationService::failed(
                user_id,
                None,
                FactorKind::EmailCode,
                ctx.attempt_id,
                ctx.session_id,
                ctx.ip.clone(),
            )
            .await?;
            return Err(FactorError::Invalid);
        }
        if let Some(existing) = FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode).await? {
            return Ok(existing);
        }
        Ok(FactorCreationService::create(user_id, FactorKind::EmailCode, "Email codes").await?)
    }

    fn user(&self) -> Result<Uuid, FactorError> {
        if let Some(refusal) = EmailCodeAuthorizationService::may_use_any_email_code(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        self.actor.user_id().ok_or(FactorError::NotFound)
    }
}

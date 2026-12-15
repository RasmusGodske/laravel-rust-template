use laravel::str::Uuid;

use super::super::EmailLinkAuthorizationService;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorCreationService, FactorError, FactorKind, FactorQueryService, FactorStepUpQueryOnBehalfService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{CurrentSession, StepUpAction};

/// Setting up email links as a factor. Nothing is proven at set-up: every later use mails the link to the address on the account,
/// and only the inbox's owner can open it, so enrolling someone else's account gains an attacker nothing.
pub struct EmailLinkSetupCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> EmailLinkSetupCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Nothing to send: the contract every kind follows has a `begin`, and for this kind it is the click itself.
    pub async fn begin(&self) -> Result<(), FactorError> {
        self.user().map(|_| ())
    }

    /// Sets the factor up. With a `session` the person is signed in and must have verified recently; without one it is the
    /// sign-in set-up path and the caller has checked the person has no factor.
    pub async fn confirm(&self, session: Option<&CurrentSession>, _ctx: &FactorContext) -> Result<Uuid, FactorError> {
        let user_id = self.user()?;
        if let Some(session) = session
            && let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
                .check(session, StepUpAction::ChangeFactors)
                .await?
                .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        if let Some(existing) = FactorQueryService::active_of_kind(user_id, FactorKind::EmailLink).await? {
            return Ok(existing);
        }
        Ok(FactorCreationService::create(user_id, FactorKind::EmailLink, "Email link").await?)
    }

    fn user(&self) -> Result<Uuid, FactorError> {
        if let Some(refusal) = EmailLinkAuthorizationService::may_use_any_email_link(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        self.actor.user_id().ok_or(FactorError::NotFound)
    }
}

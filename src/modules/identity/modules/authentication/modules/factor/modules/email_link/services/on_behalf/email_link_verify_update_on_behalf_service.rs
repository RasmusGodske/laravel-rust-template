use laravel::str::Uuid;

use super::super::EmailLinkAuthorizationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorKind, FactorQueryService, FactorRefusalReason, FactorUseCreationService,
    FactorUseQueryService,
};
use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenConsumeUpdateService};

/// Using an email link as a factor: the link was mailed by `EmailLinkRequestCreationOnBehalfService`; opening and confirming it,
/// in the browser that holds the sign-in, proves it.
pub struct EmailLinkVerifyUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> EmailLinkVerifyUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Whether the link is one made for this person and still works. It is used up when it does; a link meant for someone else
    /// is left alone. The use, or the failed try, is written down.
    pub async fn verify(&self, ctx: &FactorContext, secret: &str) -> Result<bool, FactorError> {
        if let Some(refusal) = EmailLinkAuthorizationService::may_use_any_email_link(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        let user_id: Uuid = self.actor.user_id().ok_or(FactorError::NotFound)?;
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        let factor_id = FactorQueryService::active_of_kind(user_id, FactorKind::EmailLink).await?;
        let proven = match factor_id {
            Some(_) => LinkTokenConsumeUpdateService::consume_for(secret, LinkPurpose::SecondFactor, user_id).await?,
            None => false,
        };
        match (proven, factor_id) {
            (true, Some(factor_id)) => {
                FactorUseCreationService::succeeded(
                    user_id,
                    factor_id,
                    FactorKind::EmailLink,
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
                    FactorKind::EmailLink,
                    ctx.attempt_id,
                    ctx.session_id,
                    ctx.ip.clone(),
                )
                .await?;
                Ok(false)
            }
        }
    }
}

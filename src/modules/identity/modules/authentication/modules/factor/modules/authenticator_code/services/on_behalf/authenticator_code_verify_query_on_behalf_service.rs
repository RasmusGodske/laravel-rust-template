use laravel::str::Uuid;

use super::super::{
    AuthenticatorCodeSetupCreationService, AuthenticatorCodeTotpService, AuthenticatorSecretQueryService,
    AuthenticatorSecretUpdateService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorKind, FactorQueryService, FactorRefusalReason, FactorUseCreationService,
    FactorUseQueryService,
};

/// Checking a code from the person's authenticator app, at sign-in or as a step-up.
pub struct AuthenticatorCodeVerifyQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> AuthenticatorCodeVerifyQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Whether the code is right now and new. The use or the failure is written down either way; too many failures lock the
    /// person out for a few minutes.
    pub async fn verify(&self, ctx: &FactorContext, code: &str) -> Result<bool, FactorError> {
        let user_id: Uuid = self
            .actor
            .user_id()
            .ok_or_else(|| FactorError::Refused(FactorRefusalReason::PersonOnly.refusal()))?;
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        let factor_id = FactorQueryService::active_of_kind(user_id, FactorKind::AuthenticatorCode).await?;
        let secret = match factor_id {
            Some(id) => AuthenticatorSecretQueryService::of_factor(id).await?,
            None => None,
        };
        let now_step = AuthenticatorCodeTotpService::step_at(laravel::now().timestamp().as_second());
        let accepted = secret.as_ref().and_then(|secret| {
            let key = AuthenticatorCodeSetupCreationService::key_of(&AuthenticatorSecretQueryService::plain(secret)?);
            let step = AuthenticatorCodeTotpService::matching_step(&key, now_step, code.trim())?;
            // A code for a step already used is a replay.
            secret.last_used_step.is_none_or(|last| step > last).then_some(step)
        });
        match (secret, factor_id, accepted) {
            (Some(secret), Some(factor_id), Some(step)) => {
                AuthenticatorSecretUpdateService::used(secret, step).await?;
                FactorUseCreationService::succeeded(
                    user_id,
                    factor_id,
                    FactorKind::AuthenticatorCode,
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
                    FactorKind::AuthenticatorCode,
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

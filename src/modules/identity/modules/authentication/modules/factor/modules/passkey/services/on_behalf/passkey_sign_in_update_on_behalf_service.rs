use laravel::str::Uuid;
use serde_json::{Value, json};

use super::super::{
    PasskeyAssertionVerifyService, PasskeyAuthorizationService, PasskeyChallengeCreationService,
    PasskeyRelyingPartyService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::{
    PasskeyAssertionOutcome, PasskeyAssertionResponse,
};
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorKind, FactorRefusalReason, FactorUseCreationService, FactorUseQueryService,
};

/// Finding out who someone is from their passkey, for a sign-in with no email typed: nobody is signed in yet.
pub struct PasskeySignInUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> PasskeySignInUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The options for `navigator.credentials.get({ publicKey })` with no list of passkeys: the device offers its own.
    pub async fn challenge(&self) -> Result<Value, FactorError> {
        self.allowed()?;
        let challenge = PasskeyChallengeCreationService::issue(None, "authenticate").await?;
        Ok(json!({
            "publicKey": {
                "challenge": challenge,
                "rpId": PasskeyRelyingPartyService::id(),
                "timeout": 300_000,
                "userVerification": "required",
                "allowCredentials": [],
            }
        }))
    }

    /// The person the passkey belongs to, when the response proves it; the use or the failure is written down against them.
    pub async fn verify(
        &self,
        ctx: &FactorContext,
        response: &PasskeyAssertionResponse,
    ) -> Result<Option<Uuid>, FactorError> {
        self.allowed()?;
        match PasskeyAssertionVerifyService::verify(response, None).await? {
            PasskeyAssertionOutcome::Proven { user_id, factor_id } => {
                if FactorUseQueryService::locked(user_id).await? {
                    return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
                }
                FactorUseCreationService::succeeded(
                    user_id,
                    factor_id,
                    FactorKind::Passkey,
                    ctx.attempt_id,
                    None,
                    ctx.ip.clone(),
                )
                .await?;
                Ok(Some(user_id))
            }
            PasskeyAssertionOutcome::Failed { user_id, factor_id } => {
                if let Some(user_id) = user_id {
                    FactorUseCreationService::failed(
                        user_id,
                        factor_id,
                        FactorKind::Passkey,
                        ctx.attempt_id,
                        None,
                        ctx.ip.clone(),
                    )
                    .await?;
                }
                Ok(None)
            }
        }
    }

    fn allowed(&self) -> Result<(), FactorError> {
        match PasskeyAuthorizationService::may_sign_in_any_passkey(self.actor).refusal {
            Some(refusal) => Err(FactorError::Refused(refusal)),
            None => Ok(()),
        }
    }
}

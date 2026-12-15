use laravel::str::Uuid;
use serde_json::{Value, json};

use super::super::{
    PasskeyAssertionVerifyService, PasskeyAuthorizationService, PasskeyChallengeCreationService,
    PasskeyCredentialQueryService, PasskeyRelyingPartyService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::{
    PasskeyAssertionOutcome, PasskeyAssertionResponse,
};
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorKind, FactorQueryService, FactorRefusalReason, FactorUseCreationService,
    FactorUseQueryService,
};

/// A person proving one of their own passkeys: as the second factor of a sign-in, or as a step-up. The use is written down either way.
pub struct PasskeyVerifyUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> PasskeyVerifyUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The options for `navigator.credentials.get({ publicKey })`, listing this person's passkeys.
    pub async fn challenge(&self) -> Result<Value, FactorError> {
        let user_id = self.person()?;
        let challenge = PasskeyChallengeCreationService::issue(Some(user_id), "authenticate").await?;
        let ids = FactorQueryService::active_of_user(user_id)
            .await?
            .iter()
            .filter(|factor| factor.kind == FactorKind::Passkey.as_str())
            .map(|factor| factor.id)
            .collect::<Vec<_>>();
        let allow = PasskeyCredentialQueryService::of_factors(&ids)
            .await?
            .into_iter()
            .map(|credential| json!({ "type": "public-key", "id": credential.credential_id }))
            .collect::<Vec<_>>();
        Ok(json!({
            "publicKey": {
                "challenge": challenge,
                "rpId": PasskeyRelyingPartyService::id(),
                "timeout": 300_000,
                "userVerification": "required",
                "allowCredentials": allow,
            }
        }))
    }

    /// Whether the response proves one of this person's passkeys. Too many wrong tries refuse before anything is checked.
    pub async fn verify(&self, ctx: &FactorContext, response: &PasskeyAssertionResponse) -> Result<bool, FactorError> {
        let user_id = self.person()?;
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        match PasskeyAssertionVerifyService::verify(response, Some(user_id)).await? {
            PasskeyAssertionOutcome::Proven { factor_id, .. } => {
                FactorUseCreationService::succeeded(
                    user_id,
                    factor_id,
                    FactorKind::Passkey,
                    ctx.attempt_id,
                    ctx.session_id,
                    ctx.ip.clone(),
                )
                .await?;
                Ok(true)
            }
            PasskeyAssertionOutcome::Failed { factor_id, .. } => {
                FactorUseCreationService::failed(
                    user_id,
                    factor_id,
                    FactorKind::Passkey,
                    ctx.attempt_id,
                    ctx.session_id,
                    ctx.ip.clone(),
                )
                .await?;
                Ok(false)
            }
        }
    }

    fn person(&self) -> Result<Uuid, FactorError> {
        if let Some(refusal) = PasskeyAuthorizationService::may_use_any_own_passkey(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        self.actor.user_id().ok_or(FactorError::NotFound)
    }
}

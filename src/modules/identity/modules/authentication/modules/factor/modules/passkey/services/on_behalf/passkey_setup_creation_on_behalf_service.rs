use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::str::Uuid;
use serde_json::{Value, json};

use super::super::{
    PasskeyAuthorizationService, PasskeyChallengeCreationService, PasskeyCredentialCreationService,
    PasskeyCredentialQueryService, PasskeyRegistrationVerifyService, PasskeyRelyingPartyService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeyRegistrationResponse;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorCreationService, FactorError, FactorKind, FactorQueryService, FactorStepUpQueryOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::identity::modules::authentication::{CurrentSession, StepUpAction};
use crate::modules::identity::modules::user::UserIdentityService;

/// A person setting up a passkey: the browser's options, then the proof that the device made one.
pub struct PasskeySetupCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> PasskeySetupCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The options for `navigator.credentials.create({ publicKey })`, base64url where binary. Passkeys the person has already
    /// are excluded, so a device makes one only once.
    pub async fn begin(&self) -> Result<Value, FactorError> {
        let user_id = self.person()?;
        let identity = UserIdentityService::find(user_id).await?.ok_or(FactorError::NotFound)?;
        // Where a passkey signs in with no address typed, the device must keep it findable ("required"); where it is only a second step, "preferred" lets a
        // device that cannot (an older security key) still make one.
        let resident_key = if SignInSettingQueryService::current().await?.method_enabled("passkey") {
            "required"
        } else {
            "preferred"
        };
        let challenge = PasskeyChallengeCreationService::issue(Some(user_id), "register").await?;
        let factors = FactorQueryService::active_of_user(user_id).await?;
        let ids = factors.iter().map(|factor| factor.id).collect::<Vec<_>>();
        let exclude = PasskeyCredentialQueryService::of_factors(&ids)
            .await?
            .into_iter()
            .map(|credential| json!({ "type": "public-key", "id": credential.credential_id }))
            .collect::<Vec<_>>();
        Ok(json!({
            "publicKey": {
                "challenge": challenge,
                "rp": { "id": PasskeyRelyingPartyService::id(), "name": PasskeyRelyingPartyService::name() },
                "user": {
                    "id": URL_SAFE_NO_PAD.encode(user_id.as_bytes()),
                    "name": identity.email,
                    "displayName": identity.email,
                },
                "pubKeyCredParams": [{ "type": "public-key", "alg": -7 }],
                "timeout": 300_000,
                "attestation": "none",
                "excludeCredentials": exclude,
                "authenticatorSelection": { "residentKey": resident_key, "userVerification": "required" },
            }
        }))
    }

    /// Stores the passkey once the registration verifies, and returns the factor's id. A signed-in person must have verified
    /// recently (`session`); during sign-in there is no session and the caller has checked the person has no factor yet.
    pub async fn confirm(
        &self,
        session: Option<&CurrentSession>,
        _ctx: &FactorContext,
        name: &str,
        response: &PasskeyRegistrationResponse,
    ) -> Result<Uuid, FactorError> {
        let user_id = self.person()?;
        if let Some(session) = session
            && let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
                .check(session, StepUpAction::ChangeFactors)
                .await?
                .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        let Some((credential_id, public_key, sign_count)) =
            PasskeyRegistrationVerifyService::verify(response, user_id).await?
        else {
            return Err(FactorError::Invalid);
        };
        if PasskeyCredentialQueryService::find_by_credential_id(&credential_id)
            .await?
            .is_some()
        {
            return Err(FactorError::Invalid);
        }
        let name = if name.trim().is_empty() { "Passkey" } else { name };
        let factor_id = FactorCreationService::create(user_id, FactorKind::Passkey, name).await?;
        PasskeyCredentialCreationService::create(factor_id, &credential_id, &public_key, sign_count).await?;
        Ok(factor_id)
    }

    fn person(&self) -> Result<Uuid, FactorError> {
        if let Some(refusal) = PasskeyAuthorizationService::may_use_any_own_passkey(self.actor).refusal {
            return Err(FactorError::Refused(refusal));
        }
        self.actor.user_id().ok_or(FactorError::NotFound)
    }
}

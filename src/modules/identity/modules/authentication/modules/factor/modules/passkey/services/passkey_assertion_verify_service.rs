use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::str::Uuid;
use p256::ecdsa::signature::Verifier;
use p256::ecdsa::{Signature, VerifyingKey};
use sha2::{Digest, Sha256};

use super::{
    PasskeyAuthenticatorDataQueryService, PasskeyChallengeUpdateService, PasskeyCredentialQueryService,
    PasskeyCredentialUpdateService, PasskeyRelyingPartyService,
};
use crate::modules::identity::modules::authentication::modules::factor::FactorQueryService;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::{
    PasskeyAssertionOutcome, PasskeyAssertionResponse,
};

/// Checks the answer to a sign-in prompt: the challenge, the site, that the person was there and verified, the signature and
/// that the counter did not go back (which says the passkey was copied).
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyAssertionVerifyService;

impl PasskeyAssertionVerifyService {
    /// `expected_user` is set when the page knows who is proving (second factor, step-up) and empty for a sign-in with no email.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn verify(
        response: &PasskeyAssertionResponse,
        expected_user: Option<Uuid>,
    ) -> laravel::Result<PasskeyAssertionOutcome> {
        let unknown = PasskeyAssertionOutcome::Failed {
            user_id: expected_user,
            factor_id: None,
        };
        let Some(credential) = PasskeyCredentialQueryService::find_by_credential_id(&response.id).await? else {
            return Ok(unknown);
        };
        let Some(factor) = FactorQueryService::find(credential.factor_id).await? else {
            return Ok(unknown);
        };
        let failed = PasskeyAssertionOutcome::Failed {
            user_id: Some(factor.user_id),
            factor_id: Some(factor.id),
        };
        if factor.retired_at.is_some() || expected_user.is_some_and(|expected| expected != factor.user_id) {
            return Ok(failed);
        }
        let Some(challenge) = Self::challenge_of(response) else {
            return Ok(failed);
        };
        let Some(count) = Self::checked(response, &credential.public_key) else {
            return Ok(failed);
        };
        if let Some(handle) = response
            .response
            .user_handle
            .as_deref()
            .filter(|handle| !handle.is_empty())
            && URL_SAFE_NO_PAD.decode(handle).ok().as_deref() != Some(factor.user_id.as_bytes().as_slice())
        {
            return Ok(failed);
        }
        let Some(used) = PasskeyChallengeUpdateService::consume(&challenge, "authenticate").await? else {
            return Ok(failed);
        };
        if used.user_id.is_some_and(|bound| bound != factor.user_id) {
            return Ok(failed);
        }
        // A counter that did not move forward says the passkey was copied. Authenticators that never count stay at zero.
        let stored = credential.sign_count;
        if (stored > 0 || count > 0) && count <= stored {
            return Ok(failed);
        }
        PasskeyCredentialUpdateService::advance(credential, count).await?;
        Ok(PasskeyAssertionOutcome::Proven {
            user_id: factor.user_id,
            factor_id: factor.id,
        })
    }

    /// The challenge the browser reports, once the client data is known to be a sign-in for this site.
    fn challenge_of(response: &PasskeyAssertionResponse) -> Option<String> {
        let client_data = URL_SAFE_NO_PAD.decode(&response.response.client_data_json).ok()?;
        let client: serde_json::Value = serde_json::from_slice(&client_data).ok()?;
        if client["type"] != "webauthn.get" || client["origin"] != PasskeyRelyingPartyService::origin().as_str() {
            return None;
        }
        Some(client["challenge"].as_str()?.to_owned())
    }

    /// The flags, the site hash and the signature, and the counter the authenticator reports.
    fn checked(response: &PasskeyAssertionResponse, public_key: &str) -> Option<i64> {
        let authenticator_data = URL_SAFE_NO_PAD.decode(&response.response.authenticator_data).ok()?;
        let parsed = PasskeyAuthenticatorDataQueryService::parse(&authenticator_data)?;
        let rp_hash = Sha256::digest(PasskeyRelyingPartyService::id().as_bytes());
        if parsed.rp_id_hash.as_slice() != rp_hash.as_slice() || !parsed.present_and_verified() {
            return None;
        }
        let client_data = URL_SAFE_NO_PAD.decode(&response.response.client_data_json).ok()?;
        let mut signed = authenticator_data;
        signed.extend_from_slice(&Sha256::digest(&client_data));
        let key = VerifyingKey::from_sec1_bytes(&URL_SAFE_NO_PAD.decode(public_key).ok()?).ok()?;
        let signature = Signature::from_der(&URL_SAFE_NO_PAD.decode(&response.response.signature).ok()?).ok()?;
        key.verify(&signed, &signature).ok()?;
        Some(i64::from(parsed.sign_count))
    }
}

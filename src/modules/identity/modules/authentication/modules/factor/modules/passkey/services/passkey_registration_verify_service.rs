use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::str::Uuid;
use sha2::{Digest, Sha256};

use super::{PasskeyAuthenticatorDataQueryService, PasskeyChallengeUpdateService, PasskeyRelyingPartyService};
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeyRegistrationResponse;

/// Checks the answer to a registration: the challenge, the site, that the person was there and verified, and the key.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyRegistrationVerifyService;

impl PasskeyRegistrationVerifyService {
    /// The credential id, the public key (both base64url) and the counter, when everything holds. Nothing is stored here.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn verify(
        response: &PasskeyRegistrationResponse,
        user_id: Uuid,
    ) -> laravel::Result<Option<(String, String, i64)>> {
        let Some(client_data) = URL_SAFE_NO_PAD.decode(&response.response.client_data_json).ok() else {
            return Ok(None);
        };
        let Ok(client): Result<serde_json::Value, _> = serde_json::from_slice(&client_data) else {
            return Ok(None);
        };
        if client["type"] != "webauthn.create" || client["origin"] != PasskeyRelyingPartyService::origin().as_str() {
            return Ok(None);
        }
        let Some(challenge) = client["challenge"].as_str() else {
            return Ok(None);
        };
        let Some(attested) = Self::attested(&response.response.attestation_object) else {
            return Ok(None);
        };
        let rp_hash = Sha256::digest(PasskeyRelyingPartyService::id().as_bytes());
        if attested.rp_id_hash.as_slice() != rp_hash.as_slice() || !attested.present_and_verified() {
            return Ok(None);
        }
        let Some((credential_id, public_key)) = attested.credential else {
            return Ok(None);
        };
        if URL_SAFE_NO_PAD.encode(&credential_id) != response.id {
            return Ok(None);
        }
        let Some(used) = PasskeyChallengeUpdateService::consume(challenge, "register").await? else {
            return Ok(None);
        };
        if used.user_id != Some(user_id) {
            return Ok(None);
        }
        Ok(Some((
            response.id.clone(),
            URL_SAFE_NO_PAD.encode(public_key),
            i64::from(attested.sign_count),
        )))
    }

    /// The authenticator data of an attestation object whose format is "none", the only one this module asks for.
    fn attested(attestation_object: &str) -> Option<crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeyAuthenticatorData>{
        let bytes = URL_SAFE_NO_PAD.decode(attestation_object).ok()?;
        let value: ciborium::Value = ciborium::from_reader(bytes.as_slice()).ok()?;
        let map = value.into_map().ok()?;
        let text = |name: &str| {
            map.iter()
                .find(|(key, _)| key.as_text() == Some(name))
                .map(|(_, value)| value)
        };
        if text("fmt")?.as_text()? != "none" {
            return None;
        }
        PasskeyAuthenticatorDataQueryService::parse(text("authData")?.as_bytes()?)
    }
}

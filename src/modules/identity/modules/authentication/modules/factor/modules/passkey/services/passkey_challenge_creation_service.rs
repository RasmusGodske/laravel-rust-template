use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::model::create;
use laravel::str::{self, Uuid};
use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::models::PasskeyChallenge;

/// How long a person has to answer the browser's prompt.
const CHALLENGE_MINUTES: i64 = 5;

/// The one place a challenge is made. It is only ever compared (the browser sends it back), so the database keeps its hash.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyChallengeCreationService;

impl PasskeyChallengeCreationService {
    /// A new one-time challenge, base64url, for a ceremony. `user_id` is empty when anyone with a passkey may answer.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn issue(
        user_id: Option<Uuid>,
        purpose: &str,
    ) -> laravel::Result<String> {
        let challenge = URL_SAFE_NO_PAD.encode(str::random(40));
        let expires_at: Timestamp = (laravel::now() + CHALLENGE_MINUTES.minutes()).into();
        create!(PasskeyChallenge {
            user_id,
            purpose,
            challenge: Self::hash(&challenge),
            expires_at,
        })
        .await?;
        Ok(challenge)
    }

    /// What is stored: the SHA-256 of the challenge, as hex.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn hash(
        challenge: &str,
    ) -> String {
        use sha2::{Digest, Sha256};
        hex::encode(Sha256::digest(challenge.as_bytes()))
    }
}

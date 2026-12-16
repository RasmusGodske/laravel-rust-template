use laravel::model::update;

use super::PasskeyChallengeCreationService;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::models::PasskeyChallenge;

/// Every change to a challenge: using it up.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyChallengeUpdateService;

impl PasskeyChallengeUpdateService {
    /// Uses the challenge up if it is live and made for this purpose. A second try with the same challenge gets nothing.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn consume(
        challenge: &str,
        purpose: &str,
    ) -> laravel::Result<Option<PasskeyChallenge>> {
        let Some(mut found) = PasskeyChallenge::query()
            .filter(PasskeyChallenge::challenge.eq(PasskeyChallengeCreationService::hash(challenge)))
            .first()
            .await?
        else {
            return Ok(None);
        };
        if found.used_at.is_some() || found.expires_at <= laravel::now().into() || found.purpose != purpose {
            return Ok(None);
        }
        update!(found {
            used_at: Some(laravel::now().into()) as Option<laravel::time::Timestamp>
        })
        .await?;
        Ok(Some(found))
    }
}

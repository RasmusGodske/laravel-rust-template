use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::data::SignInAttemptInfo;
use crate::modules::identity::modules::authentication::models::SignInAttempt;

/// Every read of sign-in attempts. It does not care who asks.
pub struct SignInAttemptQueryService;

impl SignInAttemptQueryService {
    /// The session key that holds the id of the attempt a person is in the middle of.
    pub(in crate::modules::identity::modules::authentication) const SESSION_KEY: &'static str = "sign_in_attempt_id";

    /// The attempt this browser is in the middle of, if it is live: not finished, not expired.
    pub(in crate::modules::identity::modules::authentication) async fn live(
        session: &Session,
    ) -> laravel::Result<Option<SignInAttempt>> {
        let Some(id) = session.get::<Uuid>(Self::SESSION_KEY) else {
            return Ok(None);
        };
        Ok(SignInAttempt::find(id)
            .await?
            .filter(|attempt| attempt.completed_at.is_none() && attempt.expires_at > laravel::now().into()))
    }

    /// What a step or a factor page may know of the attempt this browser is in the middle of.
    pub async fn current(session: &Session) -> laravel::Result<Option<SignInAttemptInfo>> {
        Ok(Self::live(session).await?.map(|attempt| Self::info(&attempt)))
    }

    pub(in crate::modules::identity::modules::authentication) fn info(attempt: &SignInAttempt) -> SignInAttemptInfo {
        SignInAttemptInfo {
            id: attempt.id,
            user_id: attempt.user_id,
            method: attempt.method.clone(),
            factors_proven: attempt.factors_proven,
        }
    }

    pub(in crate::modules::identity::modules::authentication) fn done_steps(attempt: &SignInAttempt) -> Vec<&str> {
        attempt
            .completed_steps
            .split(',')
            .filter(|key| !key.is_empty())
            .collect()
    }
}

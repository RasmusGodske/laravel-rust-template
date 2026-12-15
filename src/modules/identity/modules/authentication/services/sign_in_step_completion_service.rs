use laravel::prelude::Session;

use super::{SignInAttemptQueryService, SignInAttemptUpdateService, SignInFinishService};
use crate::modules::identity::modules::authentication::data::{SignInNext, Visitor};

/// How a step says it is done. The next step, or the session, follows.
pub struct SignInStepCompletionService;

impl SignInStepCompletionService {
    /// The step `key` is done for the attempt this browser is in the middle of; it added `extra_factors` to what was proven
    /// (the second-factor step adds one). Without a live attempt nothing happens and the person is refused.
    pub async fn complete(
        session: &Session,
        visitor: &Visitor,
        key: &str,
        extra_factors: i32,
    ) -> laravel::Result<SignInNext> {
        let Some(attempt) = SignInAttemptQueryService::live(session).await? else {
            return Ok(SignInNext::Refused);
        };
        let proven = format!("{},{key}", attempt.method);
        let attempt = SignInAttemptUpdateService::step_done(attempt, key, extra_factors).await?;
        SignInFinishService::advance(session, attempt, visitor, &proven).await
    }
}

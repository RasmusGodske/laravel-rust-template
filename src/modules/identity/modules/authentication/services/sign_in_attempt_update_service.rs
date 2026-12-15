use laravel::model::update;

use super::SignInAttemptQueryService;
use crate::modules::identity::modules::authentication::models::SignInAttempt;

/// Every change to an attempt: a step done, the attempt finished.
pub(in crate::modules::identity::modules::authentication) struct SignInAttemptUpdateService;

impl SignInAttemptUpdateService {
    pub(in crate::modules::identity::modules::authentication) async fn step_done(
        mut attempt: SignInAttempt,
        key: &str,
        extra_factors: i32,
    ) -> laravel::Result<SignInAttempt> {
        let mut done = SignInAttemptQueryService::done_steps(&attempt)
            .into_iter()
            .map(str::to_owned)
            .collect::<Vec<_>>();
        if !done.iter().any(|existing| existing == key) {
            done.push(key.to_owned());
        }
        let completed_steps = done.join(",");
        let factors_proven = attempt.factors_proven + extra_factors;
        update!(attempt {
            completed_steps,
            factors_proven
        })
        .await?;
        Ok(attempt)
    }

    pub(in crate::modules::identity::modules::authentication) async fn finish(
        mut attempt: SignInAttempt,
    ) -> laravel::Result<()> {
        update!(attempt {
            completed_at: Some(laravel::now().into()) as Option<laravel::time::Timestamp>
        })
        .await?;
        Ok(())
    }
}

use laravel::model::update;
use laravel::time::{Timestamp, ToSpan};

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

    /// Blank IP addresses and browser info older than `days`: the retention the sessions and the sign-in log have.
    pub(in crate::modules::identity::modules::authentication) async fn blank_older_than(
        days: i64,
    ) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        let old = SignInAttempt::query()
            .filter(
                SignInAttempt::created_at.lt(cutoff)
                    & (SignInAttempt::ip_address.is_not_null() | SignInAttempt::user_agent.is_not_null()),
            )
            .get()
            .await?;
        let count = old.len() as u64;
        for mut attempt in old {
            update!(attempt {
                ip_address: None::<String>,
                user_agent: None::<String>,
            })
            .await?;
        }
        Ok(count)
    }
}

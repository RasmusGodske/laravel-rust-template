use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::models::SignInAttempt;

/// The one place sign-in attempts are deleted from: rows past the time they are kept.
pub(in crate::modules::identity::modules::authentication) struct SignInAttemptDeletionService;

impl SignInAttemptDeletionService {
    pub(in crate::modules::identity::modules::authentication) async fn delete_older_than(
        days: i64,
    ) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        SignInAttempt::query()
            .filter(SignInAttempt::created_at.lt(cutoff))
            .delete()
            .await
    }
}

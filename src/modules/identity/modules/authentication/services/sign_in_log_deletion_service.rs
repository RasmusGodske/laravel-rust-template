use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::models::SignInLogEntry;

/// The one place the sign-in log is deleted from: rows past the time they are kept.
pub(in crate::modules::identity::modules::authentication) struct SignInLogDeletionService;

impl SignInLogDeletionService {
    pub(in crate::modules::identity::modules::authentication) async fn delete_older_than(
        days: i64,
    ) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        SignInLogEntry::query()
            .filter(SignInLogEntry::created_at.lt(cutoff))
            .delete()
            .await
    }
}

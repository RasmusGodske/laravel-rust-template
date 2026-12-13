use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::models::SignInLogEntry;

/// Retention: the only change a log entry gets.
pub(in crate::modules::identity::modules::authentication) struct SignInLogUpdateService;

impl SignInLogUpdateService {
    /// Blank IP addresses and browser info older than `days`.
    pub(in crate::modules::identity::modules::authentication) async fn blank_older_than(
        days: i64,
    ) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        let old = SignInLogEntry::query()
            .filter(
                SignInLogEntry::created_at.lt(cutoff)
                    & (SignInLogEntry::ip_address.is_not_null() | SignInLogEntry::user_agent.is_not_null()),
            )
            .get()
            .await?;
        let count = old.len() as u64;
        for mut entry in old {
            laravel::model::update!(entry {
                ip_address: None::<String>,
                user_agent: None::<String>,
            })
            .await?;
        }
        Ok(count)
    }
}

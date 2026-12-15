use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::modules::factor::models::FactorUse;

/// Every change to a use: a sign-in's uses are tied to the session it became, and old addresses are blanked.
pub struct FactorUseUpdateService;

impl FactorUseUpdateService {
    /// The sign-in finished: what it proved now counts for the session it became.
    pub async fn attach_session(attempt_id: Uuid, session_id: Uuid) -> laravel::Result<()> {
        let uses = FactorUse::query()
            .filter(FactorUse::sign_in_attempt_id.eq(attempt_id))
            .get()
            .await?;
        for mut one in uses {
            laravel::model::update!(one {
                user_session_id: Some(session_id) as Option<Uuid>
            })
            .await?;
        }
        Ok(())
    }

    /// Blank IP addresses older than `days`: the retention the sign-in log has.
    pub async fn blank_older_than(days: i64) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        let old = FactorUse::query()
            .filter(FactorUse::created_at.lt(cutoff) & FactorUse::ip_address.is_not_null())
            .get()
            .await?;
        let count = old.len() as u64;
        for mut one in old {
            laravel::model::update!(one {
                ip_address: None::<String>
            })
            .await?;
        }
        Ok(count)
    }
}

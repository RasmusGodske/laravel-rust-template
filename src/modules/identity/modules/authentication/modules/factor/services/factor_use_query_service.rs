use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::modules::factor::models::FactorUse;

/// How many wrong tries lock a person out for `LOCK_MINUTES`.
pub const MAX_FAILURES: u64 = 5;
const LOCK_MINUTES: i64 = 10;

/// Every read of uses. "Verified in the last five minutes?" and "too many failures?" are one query each and never ask a kind.
pub struct FactorUseQueryService;

impl FactorUseQueryService {
    /// Whether the person has failed too often in the last minutes. The check every kind's verify step asks first.
    pub async fn locked(user_id: Uuid) -> laravel::Result<bool> {
        let since: Timestamp = (laravel::now() - LOCK_MINUTES.minutes()).into();
        let failures = FactorUse::query()
            .filter(
                FactorUse::user_id.eq(user_id)
                    & FactorUse::outcome.eq("failed")
                    & FactorUse::created_at.gt(since),
            )
            .count()
            .await?;
        Ok(failures >= MAX_FAILURES)
    }

    /// Whether this session proved a factor within `minutes`.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn verified_in_session_within(session_id: Uuid, minutes: i64) -> laravel::Result<bool> {
        let since: Timestamp = (laravel::now() - minutes.minutes()).into();
        Ok(FactorUse::query()
            .filter(
                FactorUse::user_session_id.eq(session_id)
                    & FactorUse::outcome.eq("succeeded")
                    & FactorUse::created_at.gt(since),
            )
            .count()
            .await?
            > 0)
    }

    /// The latest uses and failures of a person, newest first.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn latest_of_user(user_id: Uuid, limit: usize) -> laravel::Result<Vec<FactorUse>> {
        FactorUse::query()
            .filter(FactorUse::user_id.eq(user_id))
            .order_by(FactorUse::created_at.desc())
            .limit(limit as u64)
            .get()
            .await
    }
}

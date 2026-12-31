use laravel::model::update;
use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::models::UserSession;

/// Every change to a session row: seen again, revoked, or blanked after the retention period.
pub struct UserSessionUpdateService;

impl UserSessionUpdateService {
    pub(in crate::modules::identity::modules::authentication) async fn touch(
        mut session: UserSession,
    ) -> laravel::Result<()> {
        update!(session {
            last_seen_at: laravel::now()
        })
        .await?;
        Ok(())
    }

    pub(in crate::modules::identity::modules::authentication) async fn revoke(
        mut session: UserSession,
    ) -> laravel::Result<()> {
        if session.revoked_at.is_none() {
            update!(session {
                revoked_at: laravel::now()
            })
            .await?;
        }
        Ok(())
    }

    pub(in crate::modules::identity::modules::authentication) async fn revoke_all_of_user(
        user_id: Uuid,
    ) -> laravel::Result<u64> {
        let live = UserSession::query()
            .filter(UserSession::user_id.eq(user_id) & UserSession::revoked_at.is_null())
            .get()
            .await?;
        let count = live.len() as u64;
        for session in live {
            Self::revoke(session).await?;
        }
        Ok(count)
    }

    /// Ends the live sessions a user started with one method (`oidc`): what a provider that no longer lets them in is asked to do, which leaves the sessions they
    /// started another way as they are.
    pub(in crate::modules::identity::modules::authentication) async fn revoke_of_user_by_method(
        user_id: Uuid,
        method: &str,
    ) -> laravel::Result<u64> {
        let live_sessions = UserSession::query()
            .filter(
                UserSession::user_id.eq(user_id) & UserSession::method.eq(method) & UserSession::revoked_at.is_null(),
            )
            .get()
            .await?;
        let count = live_sessions.len() as u64;
        for session in live_sessions {
            Self::revoke(session).await?;
        }
        Ok(count)
    }

    /// Retention: blank the IP address and browser info of sessions older than the retention period.
    pub(in crate::modules::identity::modules::authentication) async fn blank_older_than(
        days: i64,
    ) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        let old = UserSession::query()
            .filter(
                UserSession::created_at.lt(cutoff)
                    & (UserSession::ip_address.is_not_null() | UserSession::user_agent.is_not_null()),
            )
            .get()
            .await?;
        let count = old.len() as u64;
        for mut session in old {
            update!(session {
                ip_address: None::<String>,
                user_agent: None::<String>,
            })
            .await?;
        }
        Ok(count)
    }
}

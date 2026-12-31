use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::models::UserSession;

/// Every read of sessions. It does not care who asks.
pub(in crate::modules::identity::modules::authentication) struct UserSessionQueryService;

impl UserSessionQueryService {
    /// The session key that holds the id of the signed-in session row.
    pub(in crate::modules::identity::modules::authentication) const SESSION_ROW_KEY: &'static str = "user_session_id";

    pub(in crate::modules::identity::modules::authentication) async fn find(
        id: Uuid,
    ) -> laravel::Result<Option<UserSession>> {
        UserSession::find(id).await
    }

    pub(in crate::modules::identity::modules::authentication) async fn of_user(
        user_id: Uuid,
    ) -> laravel::Result<Vec<UserSession>> {
        UserSession::query()
            .filter(UserSession::user_id.eq(user_id))
            .order_by(UserSession::last_seen_at.desc())
            .get()
            .await
    }

    /// The live session row this request holds, if any, as much of it as a step-up check needs.
    pub(in crate::modules::identity::modules::authentication) async fn current(
        session: &Session,
    ) -> laravel::Result<Option<crate::modules::identity::modules::authentication::data::CurrentSession>> {
        let Some(id) = Self::current_id(session) else {
            return Ok(None);
        };
        Ok(Self::find(id).await?.filter(|row| row.revoked_at.is_none()).map(|row| {
            crate::modules::identity::modules::authentication::data::CurrentSession {
                id: row.id,
                signed_in_at: row.created_at,
                factors_proven: row.factors_proven,
            }
        }))
    }

    /// The id of the session row this request holds, if any.
    pub(in crate::modules::identity::modules::authentication) fn current_id(session: &Session) -> Option<Uuid> {
        session.get::<Uuid>(Self::SESSION_ROW_KEY)
    }

    /// Whether the user has a session that has not been revoked, started with this method.
    pub(in crate::modules::identity::modules::authentication) async fn has_live_session_started_with(
        user_id: Uuid,
        method: &str,
    ) -> laravel::Result<bool> {
        // A session that lapsed by its age is not live either, whether or not anybody revoked it: the project's rule for how long one lasts.
        let days = crate::modules::identity::modules::authentication::SignInRules::session_days();
        let query =
            UserSession::user_id.eq(user_id) & UserSession::method.eq(method) & UserSession::revoked_at.is_null();
        let query = if days > 0 {
            query
                & UserSession::created_at.gt(laravel::time::Timestamp::from(
                    laravel::now() - laravel::time::ToSpan::days(days),
                ))
        } else {
            query
        };
        Ok(UserSession::first_where(query).await?.is_some())
    }
}

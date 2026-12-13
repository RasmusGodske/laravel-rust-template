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

    /// The id of the session row this request holds, if any.
    pub(in crate::modules::identity::modules::authentication) fn current_id(session: &Session) -> Option<Uuid> {
        session.get::<Uuid>(Self::SESSION_ROW_KEY)
    }
}

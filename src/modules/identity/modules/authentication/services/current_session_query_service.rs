use laravel::prelude::Session;

use super::UserSessionQueryService;
use crate::modules::identity::modules::authentication::data::CurrentSession;

/// What other modules may ask of the session a request holds: its id and how it was proven.
pub struct CurrentSessionQueryService;

impl CurrentSessionQueryService {
    pub async fn of(session: &Session) -> laravel::Result<Option<CurrentSession>> {
        UserSessionQueryService::current(session).await
    }

    /// Whether the user has a session started with this sign-in method (`oidc`) that has not been revoked and has not lapsed by its age.
    pub async fn has_live_session_started_with(user_id: laravel::str::Uuid, method: &str) -> laravel::Result<bool> {
        UserSessionQueryService::has_live_session_started_with(user_id, method).await
    }
}

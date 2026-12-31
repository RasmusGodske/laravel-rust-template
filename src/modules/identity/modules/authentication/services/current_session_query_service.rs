use laravel::prelude::Session;

use super::{SessionActorResolutionService, UserSessionQueryService};
use crate::modules::identity::modules::authentication::data::CurrentSession;

/// What other modules may ask of the session a request holds: its id and how it was proven.
pub struct CurrentSessionQueryService;

impl CurrentSessionQueryService {
    /// The user a live session of this request belongs to, when it holds one.
    pub async fn user_of(session: &Session) -> laravel::Result<Option<laravel::str::Uuid>> {
        let Some(id) = UserSessionQueryService::current_id(session) else {
            return Ok(None);
        };
        Ok(UserSessionQueryService::find(id)
            .await?
            .filter(|row| row.revoked_at.is_none())
            .map(|row| row.user_id))
    }

    pub async fn of(session: &Session) -> laravel::Result<Option<CurrentSession>> {
        UserSessionQueryService::current(session).await
    }

    /// Whether the user has a session started with this sign-in method (`oidc`) that has not been revoked and has not lapsed by its age.
    pub async fn has_live_session_started_with(user_id: laravel::str::Uuid, method: &str) -> laravel::Result<bool> {
        UserSessionQueryService::has_live_session_started_with(user_id, method).await
    }

    /// The actor this session stands for, resolved in the one place that does it (a live session, inside its age, of a user who is not disabled), or nothing.
    pub async fn actor_of(
        session: &Session,
    ) -> laravel::Result<Option<crate::modules::identity::modules::actor::Actor>> {
        SessionActorResolutionService::resolve(Some(session)).await
    }
}

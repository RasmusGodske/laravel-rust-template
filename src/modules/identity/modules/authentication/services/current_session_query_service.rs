use laravel::prelude::Session;

use super::{SessionActorResolutionService, UserSessionQueryService};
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

    /// The actor this session stands for, resolved in the one place that does it (a live session, inside its age, of a user who is not disabled), or nothing.
    pub async fn actor_of(
        session: &Session,
    ) -> laravel::Result<Option<crate::modules::identity::modules::actor::Actor>> {
        SessionActorResolutionService::resolve(Some(session)).await
    }
}

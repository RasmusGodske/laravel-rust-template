use laravel::prelude::Session;

use super::UserSessionQueryService;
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
}

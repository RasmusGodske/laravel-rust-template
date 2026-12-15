use laravel::prelude::Session;

use super::UserSessionQueryService;
use crate::modules::identity::modules::authentication::data::CurrentSession;

/// What other modules may ask of the session a request holds: its id and how it was proven.
pub struct CurrentSessionQueryService;

impl CurrentSessionQueryService {
    pub async fn of(session: &Session) -> laravel::Result<Option<CurrentSession>> {
        UserSessionQueryService::current(session).await
    }
}

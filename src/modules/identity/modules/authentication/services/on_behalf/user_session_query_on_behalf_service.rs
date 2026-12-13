use laravel::prelude::Session;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::{AuthenticationError, AuthenticationSessionRow};
use crate::modules::identity::modules::authentication::services::{
    AuthenticationAuthorizationService, UserSessionQueryService,
};

/// Reading sessions for an actor: it asks the authorization service, then the query service, and returns data.
pub(in crate::modules::identity::modules::authentication) struct UserSessionQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> UserSessionQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The live sessions of the actor's own user, newest first; the one this request holds is marked current.
    pub(in crate::modules::identity::modules::authentication) async fn own(
        &self,
        session: &Session,
    ) -> Result<Vec<AuthenticationSessionRow>, AuthenticationError> {
        if let Some(refusal) = AuthenticationAuthorizationService::may_list_any_session(self.actor).refusal {
            return Err(AuthenticationError::Refused(refusal));
        }
        let user_id = self
            .actor
            .user_id()
            .ok_or_else(|| laravel::Error::msg("the list check allows only a person"))?;
        let current = UserSessionQueryService::current_id(session).map(|id| id.to_string());
        let rows = UserSessionQueryService::of_user(user_id).await?;
        Ok(rows
            .iter()
            .filter(|row| row.revoked_at.is_none())
            .filter_map(|row| AuthenticationSessionRow::from_model(row, current.as_deref()))
            .collect())
    }
}

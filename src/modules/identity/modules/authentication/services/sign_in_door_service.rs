//! The one door into a session. Every sign-in method proves who someone is, then calls this.

use laravel::prelude::Session;
use laravel::str::Uuid;

use super::{SignInLogCreationService, UserSessionCreationService, UserSessionQueryService};
use crate::modules::identity::modules::authentication::data::{AuthenticationSignInMethodKind, Visitor};
use crate::modules::identity::modules::user::UserIdentityService;

pub struct SignInDoorService;

impl SignInDoorService {
    /// Starts a session for a user who has proven who they are. A disabled or erased user is refused,
    /// whichever method proved them. The session gets a new id, so a planted one is useless.
    pub async fn complete(
        session: &Session,
        user_id: Uuid,
        method: AuthenticationSignInMethodKind,
        visitor: &Visitor,
    ) -> laravel::Result<bool> {
        let live = UserIdentityService::find(user_id)
            .await?
            .is_some_and(|identity| !identity.disabled);
        if !live {
            SignInLogCreationService::record(
                Some(user_id),
                method.as_str(),
                "refused",
                visitor.ip.clone(),
                visitor.user_agent.clone(),
            )
            .await?;
            return Ok(false);
        }
        session.regenerate()?;
        let row =
            UserSessionCreationService::start(user_id, method.as_str(), visitor.ip.clone(), visitor.user_agent.clone())
                .await?;
        session.put(UserSessionQueryService::SESSION_ROW_KEY, row.id);
        SignInLogCreationService::record(
            Some(user_id),
            method.as_str(),
            "succeeded",
            visitor.ip.clone(),
            visitor.user_agent.clone(),
        )
        .await?;
        Ok(true)
    }

    /// Writes a failed attempt to the log. `user_id` is known only when the method found a user.
    pub async fn record_failure(
        method: AuthenticationSignInMethodKind,
        user_id: Option<Uuid>,
        visitor: &Visitor,
    ) -> laravel::Result<()> {
        SignInLogCreationService::record(
            user_id,
            method.as_str(),
            "failed",
            visitor.ip.clone(),
            visitor.user_agent.clone(),
        )
        .await
    }
}

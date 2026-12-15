//! The session's source of identity: who the signed-in session stands for. One of the sources a junction's middleware runs,
//! beside the API token and the connected MCP app; nothing else reads the session to find out who is asking.

use laravel::prelude::Session;
use laravel::str::Uuid;
use laravel::time::ToSpan;

use super::{UserSessionQueryService, UserSessionUpdateService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::config::SignInRules;
use crate::modules::identity::modules::user::UserIdentityService;

/// How stale `last_seen_at` may get before a request refreshes it.
const TOUCH_AFTER_MINUTES: i64 = 5;

pub(in crate::modules::identity::modules::authentication) struct SessionActorResolutionService;

impl SessionActorResolutionService {
    /// The person a live session stands for, if it does: the session row must exist, not be revoked, and belong to a user who
    /// is not disabled.
    pub(in crate::modules::identity::modules::authentication) async fn resolve(
        session: Option<&Session>,
    ) -> laravel::Result<Option<Actor>> {
        let Some(session) = session else {
            return Ok(None);
        };
        let Some(row_id) = session.get::<Uuid>(UserSessionQueryService::SESSION_ROW_KEY) else {
            return Ok(None);
        };
        let Some(row) = UserSessionQueryService::find(row_id).await? else {
            return Ok(None);
        };
        if row.revoked_at.is_some() {
            return Ok(None);
        }
        // The project's rule for how long a session lasts, counted from signing in.
        let days = SignInRules::session_days();
        if days > 0 && row.created_at < (laravel::now() - ToSpan::days(days)).into() {
            return Ok(None);
        }
        match UserIdentityService::find(row.user_id).await? {
            Some(identity) if !identity.disabled => {}
            _ => return Ok(None),
        }
        let user_id = row.user_id;
        let stale = row.last_seen_at < (laravel::now() - laravel::time::ToSpan::minutes(TOUCH_AFTER_MINUTES)).into();
        if stale {
            UserSessionUpdateService::touch(row).await?;
        }
        Ok(Some(Actor::user(user_id)))
    }
}

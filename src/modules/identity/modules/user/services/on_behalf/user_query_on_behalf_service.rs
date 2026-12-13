use laravel::str::Uuid;

use crate::modules::activity::{ActivityQueryOnBehalfService, ActivityRow};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{UserError, UserMenu, UserRow};
use crate::modules::identity::modules::user::services::{UserAuthorizationService, UserQueryService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading users for an actor: it asks the policy, then the query service, and returns data.
pub struct UserQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> UserQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor list users at all?
    pub async fn list_any_check(&self) -> ActionCheck {
        UserAuthorizationService::may_list_any_user(self.actor).await
    }

    /// May this actor see anyone's activity?
    pub async fn activity_any_check(&self) -> ActionCheck {
        UserAuthorizationService::may_see_any_user_activity(self.actor).await
    }

    /// Does this actor manage actors (users, service accounts, their tokens and activity)? The admin question other modules
    /// ask; refused with `user.not_admin` when it does not.
    pub async fn manage_actors_check(&self) -> ActionCheck {
        UserAuthorizationService::may_manage_any_user(self.actor).await
    }

    pub async fn rows(&self) -> Result<Vec<UserRow>, UserError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        Ok(UserQueryService::all_by_creation()
            .await?
            .iter()
            .map(|user| user.row())
            .collect())
    }

    /// The signed-in person's own user, for the personal settings page.
    pub async fn own_row(&self) -> Result<UserRow, UserError> {
        let id = self.actor.user_id().ok_or(UserError::NotFound)?;
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        if let Some(refusal) = UserAuthorizationService::may_update_this_user_profile(self.actor, &user).refusal {
            return Err(UserError::Refused(refusal));
        }
        Ok(user.row())
    }

    /// The person in the user menu, for whoever is signed in as a user.
    pub async fn menu(&self) -> Result<Option<UserMenu>, UserError> {
        let Some(id) = self.actor.user_id() else {
            return Ok(None);
        };
        let Some(user) = UserQueryService::find(id).await? else {
            return Ok(None);
        };
        Ok(Some(UserMenu {
            name: user.name,
            email: user.email,
            shows_admin: self.manage_actors_check().await.is_allowed(),
        }))
    }

    /// Everything an actor did, as principal or performer, for admins.
    pub async fn activity_done_by(&self, id: Uuid) -> Result<Vec<ActivityRow>, UserError> {
        if let Some(refusal) = self.activity_any_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        Ok(ActivityQueryOnBehalfService::new(self.actor).done_by(id).await?)
    }
}

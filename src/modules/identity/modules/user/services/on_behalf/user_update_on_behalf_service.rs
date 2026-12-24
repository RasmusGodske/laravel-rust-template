use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{UserError, UserProfileInput};
use crate::modules::identity::modules::user::services::{
    UserAuthorizationService, UserQueryService, UserUpdateService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Changing a user for an actor: it asks the authorization service about this user, then the user's own rule, then calls the
/// update service.
pub struct UserUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> UserUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor make or unmake admins at all (the admin pages show the action by it)?
    pub async fn set_admin_any_check(&self) -> ActionCheck {
        UserAuthorizationService::may_grant_admin_any_user(self.actor).await
    }

    /// May this actor bring disabled users back at all?
    pub async fn enable_any_check(&self) -> ActionCheck {
        UserAuthorizationService::may_enable_any_user(self.actor).await
    }

    /// May this actor change this user's admin flag to `is_admin`, and may the user's flag change? The first refusal.
    pub async fn set_admin_check(&self, id: Uuid, is_admin: bool) -> Result<ActionCheck, UserError> {
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            UserAuthorizationService::may_set_admin_this_user(self.actor, &user).await,
            UserUpdateService::can_set_admin(&user, is_admin).await?,
        ]))
    }

    /// The identity provider's word about whether this person is an admin, applied by the sign-in through the provider (the actor is the visitor, not signed
    /// in yet, and the person is the one the provider just proved): the one change of the flag that no admin makes. The user's own rule still holds, so the last
    /// active admin keeps the flag; that refusal is not an error here, the flag simply stays.
    pub async fn follow_provider_admin(&self, id: Uuid, is_admin: bool) -> Result<(), UserError> {
        if let Some(refusal) = UserAuthorizationService::may_follow_provider_admin_any_user(self.actor).refusal {
            return Err(UserError::Refused(refusal));
        }
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        UserUpdateService::follow_provider_admin(self.actor, user, is_admin).await
    }

    /// The signed-in person changes their own profile.
    pub async fn update_profile(&self, input: UserProfileInput) -> Result<(), UserError> {
        let id = self.actor.user_id().ok_or(UserError::NotFound)?;
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        if let Some(refusal) = UserAuthorizationService::may_update_this_user_profile(self.actor, &user).refusal {
            return Err(UserError::Refused(refusal));
        }
        UserUpdateService::update_profile(self.actor, user, input).await?;
        Ok(())
    }

    pub async fn set_admin(&self, id: Uuid, is_admin: bool) -> Result<(), UserError> {
        if let Some(refusal) = self.set_admin_check(id, is_admin).await?.refusal {
            return Err(UserError::Refused(refusal));
        }
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        UserUpdateService::set_admin(self.actor, user, is_admin).await?;
        Ok(())
    }

    pub async fn enable(&self, id: Uuid) -> Result<(), UserError> {
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        if let Some(refusal) = UserAuthorizationService::may_enable_this_user(self.actor, &user)
            .await
            .refusal
        {
            return Err(UserError::Refused(refusal));
        }
        UserUpdateService::enable(self.actor, user).await?;
        Ok(())
    }
}

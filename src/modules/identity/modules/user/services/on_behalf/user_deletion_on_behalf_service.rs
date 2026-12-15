use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{UserError, UserRemovalHook};
use crate::modules::identity::modules::user::services::{
    UserAuthorizationService, UserDeletionService, UserErasureUpdateService, UserQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;

/// A user going out for an actor: it asks the authorization service about this user, then the user's own rule, then calls the
/// deletion service, then has everything the user holds revoked.
pub struct UserDeletionOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> UserDeletionOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor disable users at all?
    pub async fn disable_any_check(&self) -> ActionCheck {
        UserAuthorizationService::may_disable_any_user(self.actor).await
    }

    /// May this actor erase users at all?
    pub async fn erase_any_check(&self) -> ActionCheck {
        UserAuthorizationService::may_erase_any_user(self.actor).await
    }

    /// May this actor disable this user, and may the user be disabled? The first refusal.
    pub async fn disable_check(&self, id: Uuid) -> Result<ActionCheck, UserError> {
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            UserAuthorizationService::may_disable_this_user(self.actor, &user).await,
            UserDeletionService::can_disable(&user).await?,
        ]))
    }

    /// May this actor erase this user, and may the user be erased? The first refusal.
    pub async fn erase_check(&self, id: Uuid) -> Result<ActionCheck, UserError> {
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        Ok(ActionCheck::first_refusal([
            UserAuthorizationService::may_erase_this_user(self.actor, &user).await,
            UserDeletionService::can_erase(&user).await?,
        ]))
    }

    /// After a restore: erases again whoever the list of erased people names and the database has back. Answers how many.
    pub async fn reapply_erasures(&self) -> Result<usize, UserError> {
        if let Some(refusal) = self.erase_any_check().await.refusal {
            return Err(UserError::Refused(refusal));
        }
        Ok(UserErasureUpdateService::reapply(self.actor).await?)
    }

    /// Disables a user and revokes every session and token they have, so access stops at once.
    pub async fn disable(&self, id: Uuid) -> Result<(), UserError> {
        if let Some(refusal) = self.disable_check(id).await?.refusal {
            return Err(UserError::Refused(refusal));
        }
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        UserDeletionService::disable(self.actor, user).await?;
        self.run_hooks(id, false).await?;
        Ok(())
    }

    /// Erasure on request: the user is disabled, their name and email are replaced, their sign-in methods are deleted and
    /// everything they hold is revoked. The id stays so logs resolve to "erased user". It cannot be undone.
    pub async fn erase(&self, id: Uuid) -> Result<(), UserError> {
        if let Some(refusal) = self.erase_check(id).await?.refusal {
            return Err(UserError::Refused(refusal));
        }
        let user = UserQueryService::find(id).await?.ok_or(UserError::NotFound)?;
        let email = user.email.clone();
        UserDeletionService::erase(self.actor, user).await?;
        self.run_hooks(id, true).await?;
        OutboundMailService::forget(&email).await?;
        Ok(())
    }

    /// Every module that holds something of the user takes its step (revoke sessions and tokens, forget sign-in methods).
    async fn run_hooks(&self, id: Uuid, erased: bool) -> laravel::Result<()> {
        for hook in inventory::iter::<UserRemovalHook> {
            (hook.step)(self.actor, id, erased).await?;
        }
        Ok(())
    }
}

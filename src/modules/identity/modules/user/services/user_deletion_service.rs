use laravel::model::update;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{UserError, UserRefusalReason};
use crate::modules::identity::modules::user::events::{UserDisabled, UserErased};
use crate::modules::identity::modules::user::models::User;
use crate::modules::identity::modules::user::services::{ErasedUserIdCreationService, UserQueryService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a user goes out. A user is never deleted: they are disabled (it can be undone) or erased (it cannot). It
/// takes the actor only to record who did it.
pub(in crate::modules::identity::modules::user) struct UserDeletionService;

impl UserDeletionService {
    /// The rules about the user itself, whoever acts: the last active admin is not disabled. `disable` always runs it first.
    pub(in crate::modules::identity::modules::user) async fn can_disable(
        target: &User,
    ) -> laravel::Result<ActionCheck> {
        Self::keeps_an_admin(target).await
    }

    /// The rules about the user itself, whoever acts: the last active admin is not erased. `erase` always runs it first.
    pub(in crate::modules::identity::modules::user) async fn can_erase(target: &User) -> laravel::Result<ActionCheck> {
        Self::keeps_an_admin(target).await
    }

    async fn keeps_an_admin(user: &User) -> laravel::Result<ActionCheck> {
        if user.is_admin && user.disabled_at.is_none() {
            let admins = UserQueryService::active_admins().await?;
            if admins.iter().all(|admin| admin.id == user.id) {
                return Ok(ActionCheck::refused(UserRefusalReason::LastAdmin));
            }
        }
        Ok(ActionCheck::allowed())
    }

    pub(in crate::modules::identity::modules::user) async fn disable(
        actor: &Actor,
        mut user: User,
    ) -> Result<User, UserError> {
        if let Some(refusal) = Self::can_disable(&user).await?.refusal {
            return Err(UserError::Refused(refusal));
        }
        laravel::db::transaction(async |_| {
            update!(user {
                disabled_at: laravel::now()
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &UserDisabled {
                    id: user.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(user)
    }

    /// Disables the user and replaces name and email with a placeholder that holds only the id. No backup of the old values is
    /// kept: it is the one change that cannot be undone.
    pub(in crate::modules::identity::modules::user) async fn erase(
        actor: &Actor,
        mut user: User,
    ) -> Result<User, UserError> {
        if let Some(refusal) = Self::can_erase(&user).await?.refusal {
            return Err(UserError::Refused(refusal));
        }
        let placeholder_email = format!("erased-{}@erased.invalid", user.id);
        let now: laravel::time::Timestamp = laravel::now().into();
        laravel::db::transaction(async |_| {
            Self::blank_identity(&mut user, placeholder_email, now).await?;
            ActivityCreationService::record(
                actor,
                &UserErased {
                    id: user.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await?;
        ErasedUserIdCreationService::record(user.id)?;
        Ok(user)
    }

    /// The one change an erasure makes to the row: the person's name and email become a placeholder and the user is disabled.
    async fn blank_identity(
        user: &mut User,
        placeholder_email: String,
        now: laravel::time::Timestamp,
    ) -> laravel::Result<()> {
        update!(user {
            name: "Erased user",
            email: placeholder_email,
            is_admin: false,
            disabled_at: now.clone(),
            erased_at: now,
        })
        .await?;
        Ok(())
    }

    /// Erases a person who was erased on request and came back with a restored backup. No rule is asked: the request was granted once.
    pub(in crate::modules::identity::modules::user) async fn erase_again(mut user: User) -> laravel::Result<User> {
        let placeholder_email = format!("erased-{}@erased.invalid", user.id);
        let now: laravel::time::Timestamp = laravel::now().into();
        laravel::db::transaction(async |_| {
            Self::blank_identity(&mut user, placeholder_email, now).await?;
            ActivityCreationService::record_by_schedule(
                "users:reapply-erasures",
                &UserErased {
                    id: user.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(user)
    }
}

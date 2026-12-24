use laravel::model::update;
use laravel::time::Timestamp;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{UserError, UserProfileInput, UserRefusalReason};
use crate::modules::identity::modules::user::events::{UserEnabled, UserLostAdmin, UserMadeAdmin, UserProfileUpdated};
use crate::modules::identity::modules::user::models::User;
use crate::modules::identity::modules::user::services::UserQueryService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a user is changed. Each change and its activity entry share one transaction. It takes the actor only to
/// record who did it.
pub(in crate::modules::identity::modules::user) struct UserUpdateService;

impl UserUpdateService {
    /// The rules about the user itself, whoever acts: the last active admin keeps the admin flag. `set_admin` always runs it
    /// first.
    pub(in crate::modules::identity::modules::user) async fn can_set_admin(
        user: &User,
        is_admin: bool,
    ) -> laravel::Result<ActionCheck> {
        if !is_admin && user.is_admin && user.disabled_at.is_none() {
            let admins = UserQueryService::active_admins().await?;
            if admins.iter().all(|admin| admin.id == user.id) {
                return Ok(ActionCheck::refused(UserRefusalReason::LastAdmin));
            }
        }
        Ok(ActionCheck::allowed())
    }

    pub(in crate::modules::identity::modules::user) async fn update_profile(
        actor: &Actor,
        mut user: User,
        input: UserProfileInput,
    ) -> laravel::Result<User> {
        laravel::db::transaction(async |_| {
            update!(user { ..input }).await?;
            ActivityCreationService::record(
                actor,
                &UserProfileUpdated {
                    id: user.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(user)
    }

    pub(in crate::modules::identity::modules::user) async fn set_admin(
        actor: &Actor,
        mut user: User,
        is_admin: bool,
    ) -> Result<User, UserError> {
        if let Some(refusal) = Self::can_set_admin(&user, is_admin).await?.refusal {
            return Err(UserError::Refused(refusal));
        }
        laravel::db::transaction(async |_| {
            update!(user { is_admin }).await?;
            let id = user.id.to_string();
            if is_admin {
                ActivityCreationService::record(actor, &UserMadeAdmin { id }).await?;
            } else {
                ActivityCreationService::record(actor, &UserLostAdmin { id }).await?;
            }
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(user)
    }

    /// Makes the flag what the identity provider says, when it is not already: the last active admin keeps it (that refusal is not an error).
    pub(in crate::modules::identity::modules::user) async fn follow_provider_admin(
        actor: &Actor,
        user: User,
        is_admin: bool,
    ) -> Result<(), UserError> {
        if user.is_admin == is_admin {
            return Ok(());
        }
        match Self::set_admin(actor, user, is_admin).await {
            Ok(_) | Err(UserError::Refused(_)) => Ok(()),
            Err(other) => Err(other),
        }
    }

    /// Brings a disabled user back. Going out (disable, erase) is the deletion service's.
    pub(in crate::modules::identity::modules::user) async fn enable(
        actor: &Actor,
        mut user: User,
    ) -> laravel::Result<User> {
        laravel::db::transaction(async |_| {
            update!(user {
                disabled_at: None::<Timestamp>
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &UserEnabled {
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

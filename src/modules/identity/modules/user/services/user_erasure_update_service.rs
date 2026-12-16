use super::{ErasedUserIdQueryService, UserDeletionService, UserQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserRemovalHook;

/// Putting erasures back after a restore: everyone on the list of erased people who is not erased in the database is erased again.
pub(in crate::modules::identity::modules::user) struct UserErasureUpdateService;

impl UserErasureUpdateService {
    /// Erases again whoever the list names and the database has back. `as_actor` runs the steps that need one (revoking sessions, tokens
    /// and apps): an administrator of the restored database. Answers how many were erased.
    pub async fn reapply(as_actor: &Actor) -> laravel::Result<usize> {
        let mut count = 0;
        for id in ErasedUserIdQueryService::all() {
            let Some(user) = UserQueryService::find(id).await? else {
                continue;
            };
            if user.erased_at.is_some() {
                continue;
            }
            UserDeletionService::erase_again(as_actor, user).await?;
            for hook in inventory::iter::<UserRemovalHook> {
                (hook.step)(as_actor, id, true).await?;
            }
            count += 1;
        }
        Ok(count)
    }
}

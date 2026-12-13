use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::SignInMethodDeletionService;
use crate::modules::identity::modules::user::{UserRemovalFuture, UserRemovalHook};

/// When a user is erased, their sign-in methods are deleted.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) struct UserSignInRemovalService;

impl UserSignInRemovalService {
    fn forget_methods<'a>(_actor: &'a Actor, user_id: Uuid, erased: bool) -> UserRemovalFuture<'a> {
        Box::pin(async move {
            if erased {
                SignInMethodDeletionService::forget_user(user_id).await?;
            }
            Ok(())
        })
    }
}

inventory::submit! {
    UserRemovalHook { step: UserSignInRemovalService::forget_methods }
}

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionUpdateOnBehalfService;
use crate::modules::identity::modules::user::{UserRemovalFuture, UserRemovalHook};

/// When a user is disabled or erased, every session, token and MCP app they hold is revoked at once.
pub(in crate::modules::identity::modules::authentication) struct UserSessionRemovalService;

impl UserSessionRemovalService {
    fn revoke_everything<'a>(actor: &'a Actor, user_id: Uuid, _erased: bool) -> UserRemovalFuture<'a> {
        Box::pin(async move {
            UserSessionUpdateOnBehalfService::new(actor)
                .revoke_everything_of_user(user_id)
                .await
                .map_err(|_| laravel::Error::msg("could not revoke what the user holds"))
        })
    }
}

inventory::submit! {
    UserRemovalHook { step: UserSessionRemovalService::revoke_everything }
}

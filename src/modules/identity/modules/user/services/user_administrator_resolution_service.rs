use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::UserQueryService;

/// The one place a person who runs a command on the server becomes an actor: the administrator they name by email. Commands never
/// build an actor themselves, and they never run as nobody.
pub struct UserAdministratorResolutionService;

impl UserAdministratorResolutionService {
    /// The actor for the administrator with this email, or `None` when nobody has it. Whether they may do the thing is the
    /// on-behalf service's question, as for any actor.
    pub async fn by_email(email: &str) -> laravel::Result<Option<Actor>> {
        Ok(UserQueryService::find_by_email(&email.trim().to_lowercase())
            .await?
            .map(|user| Actor::user(user.id)))
    }
}

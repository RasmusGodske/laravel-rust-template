use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

/// Questions about what the methods hold for a user, as one call, so that no method names another.
pub struct SignInMethodQueryService;

impl SignInMethodQueryService {
    /// Whether the user has a credential of their own that a provider did not vouch for (a password, say). An account somebody signed up for with a
    /// password is the one a victim's email could be linked to by someone else.
    pub async fn has_a_credential_of_their_own(user_id: Uuid) -> laravel::Result<bool> {
        for registration in SignInRegistryQueryService::all() {
            if let Some(own_credential) = registration.own_credential
                && own_credential(user_id).await?
            {
                return Ok(true);
            }
        }
        Ok(false)
    }
}

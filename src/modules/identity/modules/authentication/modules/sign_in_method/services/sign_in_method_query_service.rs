use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

/// Questions about what the methods hold for a user, as one call, so that no method names another.
pub struct SignInMethodQueryService;

impl SignInMethodQueryService {
    /// The key of the method that takes the secret a sign-up form carries (a password): it is given to the new account, and a sign-up has proved itself by it.
    /// None where no registered method does.
    #[must_use]
    pub fn key_of_the_method_taking_the_sign_up_secret() -> Option<&'static str> {
        SignInRegistryQueryService::all()
            .into_iter()
            .find(|registration| registration.takes_sign_up_secret)
            .map(|registration| registration.key)
    }

    /// Whether the user has a credential of their own that a provider did not vouch for (a password, say). An account somebody signed up for with a
    /// password is the one a victim's email could be linked to by someone else.
    pub async fn has_a_credential_of_their_own(user_id: Uuid) -> laravel::Result<bool> {
        for registration in SignInRegistryQueryService::all() {
            if let Some(has_own_credential) = registration.has_own_credential
                && has_own_credential(user_id).await?
            {
                return Ok(true);
            }
        }
        Ok(false)
    }
}

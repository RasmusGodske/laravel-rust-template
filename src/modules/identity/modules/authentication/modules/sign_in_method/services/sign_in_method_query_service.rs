use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

/// Questions about what the methods hold for a user, as one call, so that no method names another.
pub struct SignInMethodQueryService;

impl SignInMethodQueryService {
    /// The key of the method a person has proved themselves with when an account is made by signing up with a credential of its own (the method that takes
    /// the secret the form carries, and that a sign-up can use). None where no registered method is one.
    #[must_use]
    pub fn proof_of_a_sign_up() -> Option<&'static str> {
        SignInRegistryQueryService::all()
            .into_iter()
            .find(|registration| registration.signs_up && registration.own_credential.is_some())
            .map(|registration| registration.key)
    }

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

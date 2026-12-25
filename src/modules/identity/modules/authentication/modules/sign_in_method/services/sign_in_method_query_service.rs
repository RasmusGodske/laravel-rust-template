use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordSignInQueryService;

/// Questions about what the methods hold for a user, as one call, so that no method names another.
pub struct SignInMethodQueryService;

impl SignInMethodQueryService {
    /// Whether the user has a credential of their own that a provider did not vouch for: a password. An account somebody signed up for with a password is the
    /// one a victim's email could be linked to by someone else.
    pub async fn has_a_credential_of_their_own(user_id: Uuid) -> laravel::Result<bool> {
        PasswordSignInQueryService::has_password(user_id).await
    }
}

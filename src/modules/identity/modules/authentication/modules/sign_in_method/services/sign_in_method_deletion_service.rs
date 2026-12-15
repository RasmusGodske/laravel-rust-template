use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::FactorDeletionService;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::MagicLinkSignInDeletionService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSignInDeletionService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordSignInDeletionService;

/// Everything the methods hold for a user, as one call: used when a user is erased.
pub struct SignInMethodDeletionService;

impl SignInMethodDeletionService {
    pub async fn forget_user(user_id: Uuid) -> laravel::Result<()> {
        PasswordSignInDeletionService::forget(user_id).await?;
        MagicLinkSignInDeletionService::forget(user_id).await?;
        OidcSignInDeletionService::forget(user_id).await?;
        FactorDeletionService::forget_user(user_id).await?;
        Ok(())
    }
}

use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::FactorDeletionService;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

/// Everything the methods hold for a user, as one call: used when a user is erased. Each registered method forgets its own; the factors (a passkey, an
/// email link) are the factor module's, shared with the second step.
pub struct SignInMethodDeletionService;

impl SignInMethodDeletionService {
    pub async fn forget_user(user_id: Uuid) -> laravel::Result<()> {
        for registration in SignInRegistryQueryService::all() {
            if let Some(forget) = registration.forget {
                forget(user_id).await?;
            }
        }
        FactorDeletionService::forget_user(user_id).await?;
        Ok(())
    }
}

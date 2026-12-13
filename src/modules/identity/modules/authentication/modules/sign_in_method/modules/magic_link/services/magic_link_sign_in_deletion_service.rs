use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::models::MagicLinkSignIn;

/// The one place a magic-link enrolment is deleted.
pub struct MagicLinkSignInDeletionService;

impl MagicLinkSignInDeletionService {
    pub async fn forget(user_id: Uuid) -> laravel::Result<()> {
        MagicLinkSignIn::query()
            .filter(MagicLinkSignIn::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }
}

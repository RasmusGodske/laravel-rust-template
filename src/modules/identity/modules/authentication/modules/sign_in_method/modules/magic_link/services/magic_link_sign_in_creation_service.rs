use laravel::model::create;
use laravel::str::Uuid;

use super::MagicLinkSignInQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::models::MagicLinkSignIn;

/// The one place a magic-link enrolment is created.
pub struct MagicLinkSignInCreationService;

impl MagicLinkSignInCreationService {
    /// Lets a user sign in by magic link. Called when a user comes to exist.
    pub async fn enroll(user_id: Uuid) -> laravel::Result<()> {
        if !MagicLinkSignInQueryService::is_enrolled(user_id).await? {
            create!(MagicLinkSignIn { user_id }).await?;
        }
        Ok(())
    }
}

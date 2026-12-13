use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::models::MagicLinkSignIn;

/// Every read of magic-link enrolments.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkSignInQueryService;

impl MagicLinkSignInQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn is_enrolled(
        user_id: Uuid,
    ) -> laravel::Result<bool> {
        Ok(MagicLinkSignIn::first_where(MagicLinkSignIn::user_id.eq(user_id))
            .await?
            .is_some())
    }
}

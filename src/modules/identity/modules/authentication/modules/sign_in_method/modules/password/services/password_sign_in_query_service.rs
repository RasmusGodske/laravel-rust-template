use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::models::PasswordSignIn;

/// Every read of password sign-ins.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordSignInQueryService;

impl PasswordSignInQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn of_user(
        user_id: Uuid,
    ) -> laravel::Result<Option<PasswordSignIn>> {
        PasswordSignIn::first_where(PasswordSignIn::user_id.eq(user_id)).await
    }
}

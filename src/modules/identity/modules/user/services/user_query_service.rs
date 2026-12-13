use laravel::str::Uuid;

use crate::modules::identity::modules::user::models::User;

/// Every read of users. Functions are named after the question they answer. It does not care who asks.
pub(in crate::modules::identity::modules::user) struct UserQueryService;

impl UserQueryService {
    pub(in crate::modules::identity::modules::user) async fn all_by_creation() -> laravel::Result<Vec<User>> {
        User::query().order_by(User::created_at.asc()).get().await
    }

    pub(in crate::modules::identity::modules::user) async fn find(id: Uuid) -> laravel::Result<Option<User>> {
        User::find(id).await
    }

    pub(in crate::modules::identity::modules::user) async fn find_by_email(
        email: &str,
    ) -> laravel::Result<Option<User>> {
        User::first_where(User::email.eq(email)).await
    }

    /// The admins who can still sign in.
    pub(in crate::modules::identity::modules::user) async fn active_admins() -> laravel::Result<Vec<User>> {
        User::query()
            .filter(User::is_admin.eq(true) & User::disabled_at.is_null())
            .get()
            .await
    }
}

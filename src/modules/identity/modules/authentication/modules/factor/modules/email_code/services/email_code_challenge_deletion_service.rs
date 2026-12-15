use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::models::EmailCodeChallenge;

/// The one place challenges are removed: erasing a user forgets every code sent to them.
pub struct EmailCodeChallengeDeletionService;

impl EmailCodeChallengeDeletionService {
    pub async fn forget_user(user_id: Uuid) -> laravel::Result<()> {
        EmailCodeChallenge::query()
            .filter(EmailCodeChallenge::user_id.eq(user_id))
            .delete()
            .await?;
        Ok(())
    }

    /// Deletes the codes made more than `days` ago: used or not, they expired within minutes.
    pub async fn delete_older_than(days: i64) -> laravel::Result<u64> {
        let cutoff: laravel::time::Timestamp = (laravel::now() - laravel::time::ToSpan::days(days)).into();
        EmailCodeChallenge::query()
            .filter(EmailCodeChallenge::created_at.lt(cutoff))
            .delete()
            .await
    }
}

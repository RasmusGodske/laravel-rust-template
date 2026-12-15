use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::models::LinkToken;

/// The one place links are deleted from: used or expired ones, once they are past the time records are kept.
pub(in crate::modules::identity::modules::authentication) struct LinkTokenDeletionService;

impl LinkTokenDeletionService {
    pub(in crate::modules::identity::modules::authentication) async fn delete_finished_older_than(
        days: i64,
    ) -> laravel::Result<u64> {
        let cutoff: Timestamp = (laravel::now() - days.days()).into();
        LinkToken::query()
            .filter(LinkToken::expires_at.lt(cutoff))
            .delete()
            .await
    }
}

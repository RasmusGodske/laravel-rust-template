use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::models::FactorChange;

/// Every read of changes to factors. It does not care who asks.
pub(in crate::modules::identity::modules::authentication::modules::factor) struct FactorChangeQueryService;

impl FactorChangeQueryService {
    /// The latest changes of a person's factors, newest first.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn latest_of_user(
        user_id: Uuid,
        limit: usize,
    ) -> laravel::Result<Vec<FactorChange>> {
        FactorChange::query()
            .filter(FactorChange::user_id.eq(user_id))
            .order_by(FactorChange::created_at.desc())
            .limit(limit as u64)
            .get()
            .await
    }
}

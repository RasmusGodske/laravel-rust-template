use laravel::str::Uuid;

use crate::modules::identity::modules::service_account::models::ServiceAccount;

/// Every read of service accounts. It does not care who asks.
pub(in crate::modules::identity::modules::service_account) struct ServiceAccountQueryService;

impl ServiceAccountQueryService {
    pub(in crate::modules::identity::modules::service_account) async fn all_by_creation()
    -> laravel::Result<Vec<ServiceAccount>> {
        ServiceAccount::query()
            .order_by(ServiceAccount::created_at.asc())
            .get()
            .await
    }

    pub(in crate::modules::identity::modules::service_account) async fn find(
        id: Uuid,
    ) -> laravel::Result<Option<ServiceAccount>> {
        ServiceAccount::find(id).await
    }
}

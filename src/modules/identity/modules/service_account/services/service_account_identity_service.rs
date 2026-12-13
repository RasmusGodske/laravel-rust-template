use laravel::str::Uuid;

use super::ServiceAccountQueryService;

/// What authentication needs before an actor exists: is this account there and enabled. It does not care who asks.
pub struct ServiceAccountIdentityService;

impl ServiceAccountIdentityService {
    pub async fn is_enabled(id: Uuid) -> laravel::Result<bool> {
        Ok(ServiceAccountQueryService::find(id)
            .await?
            .is_some_and(|account| account.disabled_at.is_none()))
    }
}

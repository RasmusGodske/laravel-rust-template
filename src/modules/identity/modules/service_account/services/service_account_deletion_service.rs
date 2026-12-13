use laravel::model::update;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountError;
use crate::modules::identity::modules::service_account::events::ServiceAccountDisabled;
use crate::modules::identity::modules::service_account::models::ServiceAccount;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a service account goes out. A service account is never deleted: it is disabled, and can be enabled again.
/// It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::service_account) struct ServiceAccountDeletionService;

impl ServiceAccountDeletionService {
    /// The rules about the account itself, whoever acts. `disable` always runs it first. None today.
    pub(in crate::modules::identity::modules::service_account) fn can_disable(
        _account: &ServiceAccount,
    ) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::identity::modules::service_account) async fn disable(
        actor: &Actor,
        mut account: ServiceAccount,
    ) -> Result<ServiceAccount, ServiceAccountError> {
        if let Some(refusal) = Self::can_disable(&account).refusal {
            return Err(ServiceAccountError::Refused(refusal));
        }
        laravel::db::transaction(async |_| {
            update!(account {
                disabled_at: laravel::now()
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &ServiceAccountDisabled {
                    id: account.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(account)
    }
}

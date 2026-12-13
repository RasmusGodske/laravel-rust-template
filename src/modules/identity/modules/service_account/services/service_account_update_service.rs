use laravel::model::update;
use laravel::time::Timestamp;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountError;
use crate::modules::identity::modules::service_account::events::ServiceAccountEnabled;
use crate::modules::identity::modules::service_account::models::ServiceAccount;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a service account is changed: it is brought back after being disabled. Going out is the deletion service's.
/// It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::service_account) struct ServiceAccountUpdateService;

impl ServiceAccountUpdateService {
    /// The rules about the account itself, whoever acts. `enable` always runs it first. None today.
    pub(in crate::modules::identity::modules::service_account) fn can_enable(_account: &ServiceAccount) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::identity::modules::service_account) async fn enable(
        actor: &Actor,
        mut account: ServiceAccount,
    ) -> Result<ServiceAccount, ServiceAccountError> {
        if let Some(refusal) = Self::can_enable(&account).refusal {
            return Err(ServiceAccountError::Refused(refusal));
        }
        laravel::db::transaction(async |_| {
            update!(account {
                disabled_at: None::<Timestamp>
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &ServiceAccountEnabled {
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

use laravel::model::create;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountInput;
use crate::modules::identity::modules::service_account::events::ServiceAccountCreated;
use crate::modules::identity::modules::service_account::models::ServiceAccount;

/// The one place a service account is created. It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::service_account) struct ServiceAccountCreationService;

impl ServiceAccountCreationService {
    pub(in crate::modules::identity::modules::service_account) async fn create(
        actor: &Actor,
        input: ServiceAccountInput,
    ) -> laravel::Result<ServiceAccount> {
        laravel::db::transaction(async |_| {
            let account = create!(ServiceAccount { ..input }).await?;
            ActivityCreationService::record(
                actor,
                &ServiceAccountCreated {
                    id: account.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(account)
        })
        .await
    }
}

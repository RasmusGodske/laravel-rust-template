use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::service_account::{
    ServiceAccountCreationOnBehalfService, ServiceAccountDeletionOnBehalfService, ServiceAccountError,
    ServiceAccountInput, ServiceAccountQueryOnBehalfService, ServiceAccountUpdateOnBehalfService,
};
use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

fn input(name: &str) -> ServiceAccountInput {
    serde_json::from_value(serde_json::json!({ "name": name })).unwrap()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn only_an_admin_manages_service_accounts(_app: Application) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let normal = Actor::user(user_with_password("ada@example.com", false).await);

    let made = ServiceAccountCreationOnBehalfService::new(&admin)
        .create(input("Importer"))
        .await
        .unwrap();
    let id = made.id.parse().unwrap();

    assert!(
        ServiceAccountQueryOnBehalfService::new(&admin)
            .list_any_check()
            .await
            .is_allowed()
    );
    assert!(
        !ServiceAccountQueryOnBehalfService::new(&normal)
            .list_any_check()
            .await
            .is_allowed()
    );
    assert!(matches!(
        ServiceAccountQueryOnBehalfService::new(&normal).rows().await,
        Err(ServiceAccountError::Refused(_))
    ));
    assert!(matches!(
        ServiceAccountCreationOnBehalfService::new(&normal)
            .create(input("X"))
            .await,
        Err(ServiceAccountError::Refused(_))
    ));
    assert!(matches!(
        ServiceAccountDeletionOnBehalfService::new(&normal).disable(id).await,
        Err(ServiceAccountError::Refused(_))
    ));

    ServiceAccountDeletionOnBehalfService::new(&admin)
        .disable(id)
        .await
        .unwrap();
    assert!(ServiceAccountQueryOnBehalfService::new(&admin).rows().await.unwrap()[0].disabled);
    assert!(matches!(
        ServiceAccountUpdateOnBehalfService::new(&normal).enable(id).await,
        Err(ServiceAccountError::Refused(_))
    ));
    ServiceAccountUpdateOnBehalfService::new(&admin)
        .enable(id)
        .await
        .unwrap();
    assert!(!ServiceAccountQueryOnBehalfService::new(&admin).rows().await.unwrap()[0].disabled);
    Ok(())
}

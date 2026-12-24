use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::api_token::{
    ApiTokenCreationOnBehalfService, ApiTokenError, ApiTokenInput, ApiTokenQueryOnBehalfService,
};
use app::modules::identity::modules::service_account::{
    ServiceAccountCreationOnBehalfService, ServiceAccountDeletionOnBehalfService, ServiceAccountInput,
};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

fn token_for(account: Option<laravel::str::Uuid>, days: i64) -> ApiTokenInput {
    ApiTokenInput {
        name: "importer".into(),
        expires_in_days: days,
        service_account_id: account,
    }
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_makes_a_token_for_a_service_account_on_its_page(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.post("/app/settings/service-accounts")
        .with_cookies_from(&admin)
        .form([("name", "Importer")])
        .await;
    let id: String = laravel::db::table("service_accounts").pluck("id").await?.remove(0);

    let made = app
        .post(format!("/app/settings/service-accounts/{id}/tokens"))
        .with_cookies_from(&admin)
        .form([("name", "ci"), ("expires_in_days", "30")])
        .await;
    made.assert_inertia()
        .component("identity/service_account/ServiceAccounts")
        .has("new_secret");
    assert_eq!(laravel::db::table("api_tokens").count().await?, 1);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_service_account_token_works_until_the_account_is_disabled_and_only_an_admin_makes_one(
    app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let normal = Actor::user(user_with_password("ada@example.com", false).await);
    let account = ServiceAccountCreationOnBehalfService::new(&admin)
        .create(serde_json::from_value::<ServiceAccountInput>(
            serde_json::json!({ "name": "Importer" }),
        )?)
        .await
        .unwrap();
    let account_id: laravel::str::Uuid = account.id.parse().unwrap();

    assert!(matches!(
        ApiTokenCreationOnBehalfService::new(&normal)
            .create(token_for(Some(account_id), 7))
            .await,
        Err(ApiTokenError::Refused(_))
    ));
    assert!(matches!(
        ApiTokenCreationOnBehalfService::new(&admin)
            .create(token_for(Some(account_id), 400))
            .await,
        Err(ApiTokenError::BadLifetime)
    ));
    let made = ApiTokenCreationOnBehalfService::new(&admin)
        .create(token_for(Some(account_id), 7))
        .await
        .unwrap();

    app.get("/api/v1/cars").token(&made.secret).await.assert_ok();
    ServiceAccountDeletionOnBehalfService::new(&admin)
        .disable(account_id)
        .await
        .unwrap();
    app.get("/api/v1/cars").token(&made.secret).await.assert_unauthorized();

    // A service account's token is not listed among a person's own.
    assert!(
        ApiTokenQueryOnBehalfService::new(&admin)
            .own_rows()
            .await
            .unwrap()
            .is_empty()
    );
    assert!(
        !ApiTokenQueryOnBehalfService::new(&Actor::service_account(account_id))
            .list_own_any_check()
            .is_allowed()
    );
    Ok(())
}

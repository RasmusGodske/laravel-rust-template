use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_lists_creates_disables_and_enables_service_accounts(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    app.get("/app/settings/service-accounts")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/service_account/ServiceAccounts")
        .equals("create_check.refusal", serde_json::Value::Null);
    // Making one is a page of its own, with the list as its way back.
    app.get("/app/settings/service-accounts/create")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/service_account/ServiceAccountNew")
        .has_count("breadcrumbs", 3);
    app.post("/app/settings/service-accounts")
        .with_cookies_from(&admin)
        .form([("name", "Importer")])
        .await;
    assert_eq!(laravel::db::table("service_accounts").count().await?, 1);

    let id: String = laravel::db::table("service_accounts").pluck("id").await?.remove(0);
    app.post(format!("/app/settings/service-accounts/{id}/disable"))
        .with_cookies_from(&admin)
        .await;
    assert_eq!(
        laravel::db::table("service_accounts")
            .filter(laravel::db::col("disabled_at").is_null())
            .count()
            .await?,
        0
    );
    app.post(format!("/app/settings/service-accounts/{id}/enable"))
        .with_cookies_from(&admin)
        .await;
    assert_eq!(
        laravel::db::table("service_accounts")
            .filter(laravel::db::col("disabled_at").is_null())
            .count()
            .await?,
        1
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_normal_person_is_refused_every_service_account_page(app: Application) {
    user_with_password("ada@example.com", false).await;
    let normal = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/service-accounts")
        .with_cookies_from(&normal)
        .form([("name", "X")])
        .await
        .assert_forbidden();
    app.get("/app/settings/service-accounts")
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
}

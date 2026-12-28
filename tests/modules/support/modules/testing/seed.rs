use app::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordVerifyQueryService;
use laravel::testing::prelude::*;

fn seeded_app() -> Application {
    app::modules::support::modules::testing::configure()
        .seed(app::seeders::database)
        .create()
}

#[laravel::test(app = seeded_app)]
async fn seeding_an_empty_database_succeeds_and_the_printed_login_works(app: Application) -> laravel::Result<()> {
    let response = app
        .post("/auth/sign-in/password")
        .form([("email", "admin@example.com"), ("password", "dev-password-1234")])
        .await;
    response.assert_redirect_to("/app");
    app.get("/app/settings/users")
        .with_cookies_from(&response)
        .await
        .assert_ok();

    // An admin, a normal user, a person on the company domain and twelve more people, three service accounts, twenty cars and their activity.
    assert_eq!(laravel::db::table("users").count().await?, 15);
    assert_eq!(laravel::db::table("service_accounts").count().await?, 3);
    assert_eq!(laravel::db::table("cars").count().await?, 20);
    assert!(laravel::db::table("activity_entries").count().await? >= 40);
    assert!(
        PasswordVerifyQueryService::verify("user@example.com", "dev-password-1234")
            .await?
            .is_some()
    );
    Ok(())
}

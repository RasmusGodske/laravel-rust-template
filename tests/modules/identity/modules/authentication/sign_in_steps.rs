use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

fn app_with_admin_second_factor() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("AUTH_SECOND_FACTOR", "admins")
        .create()
}

#[laravel::test(app = app_with_admin_second_factor)]
async fn an_admin_who_proved_one_factor_gets_no_session_until_the_second_step(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let response = sign_in(&app, "root@example.com").await;

    response.assert_redirect_to("/auth/second-factor");
    app.get("/app/cars")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/auth/sign-in");
    let sessions = laravel::db::table("user_sessions").count().await?;
    let attempts = laravel::db::table("sign_in_attempts").count().await?;
    assert_eq!(sessions, 0);
    assert_eq!(attempts, 1);
    Ok(())
}

#[laravel::test(app = app_with_admin_second_factor)]
async fn a_person_the_rule_does_not_name_goes_straight_in(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;

    response.assert_redirect_to("/app");
    app.get("/app/cars").with_cookies_from(&response).await.assert_ok();
    assert_eq!(laravel::db::table("user_sessions").count().await?, 1);
    Ok(())
}

#[laravel::test(app = app_with_admin_second_factor)]
async fn the_step_page_is_for_someone_in_the_middle_of_a_sign_in(app: Application) {
    app.get("/auth/second-factor").await.assert_redirect_to("/auth/sign-in");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn without_a_rule_nobody_is_asked_for_a_second_factor(app: Application) {
    user_with_password("root@example.com", true).await;
    sign_in(&app, "root@example.com").await.assert_redirect_to("/app");
}

fn app_with_one_day_sessions() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("AUTH_SESSION_DAYS", "1")
        .create()
}

#[laravel::test(app = app_with_one_day_sessions)]
async fn a_session_ends_when_the_project_says_it_lasts_no_longer(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.get("/app/cars").with_cookies_from(&response).await.assert_ok();

    laravel::db::table("user_sessions")
        .update(laravel::db::values! { created_at: "2000-01-01 00:00:00" })
        .await?;
    app.get("/app/cars")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/auth/sign-in");
    Ok(())
}

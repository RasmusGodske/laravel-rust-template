use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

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

    app.travel(2.days());
    app.get("/app/cars")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/auth/sign-in");
    Ok(())
}

/// The newest six-digit code mailed to the address.
async fn code_sent_to(email: &str) -> String {
    let mail = app::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService::sent_to(email)
        .await
        .unwrap()
        .into_iter()
        .next()
        .expect("no mail was sent");
    mail.body
        .split_whitespace()
        .map(|word| word.trim_end_matches('.'))
        .find(|word| word.len() == 6 && word.chars().all(|c| c.is_ascii_digit()))
        .expect("the mail has no code")
        .to_owned()
}

#[laravel::test(app = app_with_admin_second_factor)]
async fn an_admin_with_no_factor_sets_one_up_then_proves_it_at_every_sign_in(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let first = sign_in(&app, "root@example.com").await;
    first.assert_redirect_to("/auth/second-factor");
    app.get("/auth/second-factor")
        .with_cookies_from(&first)
        .await
        .assert_ok();

    // With nothing to use, a factor is set up here, proven by its first code.
    app.post("/auth/second-factor/setup")
        .with_cookies_from(&first)
        .form([("kind", "email_code")])
        .await;
    let code = code_sent_to("root@example.com").await;
    let done = app
        .post("/auth/second-factor/setup/confirm")
        .with_cookies_from(&first)
        .form([("kind", "email_code"), ("code", code.as_str())])
        .await;
    done.assert_redirect_to("/app");
    app.get("/app/cars").with_cookies_from(&done).await.assert_ok();

    // Next sign-in: the factor exists, so it is used; a wrong code does not pass, the right one does.
    let second = sign_in(&app, "root@example.com").await;
    second.assert_redirect_to("/auth/second-factor");
    app.post("/auth/second-factor/challenge")
        .with_cookies_from(&second)
        .form([("kind", "email_code")])
        .await;
    let code = code_sent_to("root@example.com").await;
    let wrong = app
        .post("/auth/second-factor/verify")
        .with_cookies_from(&second)
        .form([("kind", "email_code"), ("code", "000000")])
        .await;
    wrong.assert_redirect_to("/auth/second-factor");
    app.get("/app/cars")
        .with_cookies_from(&second)
        .await
        .assert_redirect_to("/auth/sign-in");
    let passed = app
        .post("/auth/second-factor/verify")
        .with_cookies_from(&second)
        .form([("kind", "email_code"), ("code", code.as_str())])
        .await;
    // The cars page was asked for before signing in, so that is where the finished sign-in goes.
    passed.assert_redirect_to("/app/cars");
    app.get("/app/cars").with_cookies_from(&passed).await.assert_ok();

    // Both sessions say two factors were proven, and the uses are on record.
    let sessions = laravel::db::table("user_sessions")
        .filter(laravel::db::col("factors_proven").eq(2))
        .count()
        .await?;
    assert_eq!(sessions, 2);
    Ok(())
}

mod reset;

mod sign_up_length;
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn signing_in_by_password_starts_a_session_and_writes_the_log(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    response.assert_redirect_to("/app");

    app.get("/app/cars").with_cookies_from(&response).await.assert_ok();

    let sessions = laravel::db::table("user_sessions")
        .filter(laravel::db::col("method").eq("password"))
        .count()
        .await?;
    let logged = laravel::db::table("sign_in_log")
        .filter(laravel::db::col("outcome").eq("succeeded"))
        .count()
        .await?;
    assert_eq!(sessions, 1);
    assert_eq!(logged, 1);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_wrong_password_and_an_unknown_email_get_the_same_answer(app: Application) {
    user_with_password("ada@example.com", false).await;
    let wrong = app
        .post("/auth/sign-in/password")
        .form([("email", "ada@example.com"), ("password", "nope-nope-nope")])
        .await;
    let unknown = app
        .post("/auth/sign-in/password")
        .form([("email", "nobody@example.com"), ("password", "nope-nope-nope")])
        .await;
    wrong.assert_redirect_to("/auth/sign-in");
    unknown.assert_redirect_to("/auth/sign-in");
    // The refusal stands at the password field, the same for both: it names no field that is wrong.
    wrong.assert_invalid_messages(&[("password", "That email and password do not match.")]);
    unknown.assert_invalid_messages(&[("password", "That email and password do not match.")]);
}

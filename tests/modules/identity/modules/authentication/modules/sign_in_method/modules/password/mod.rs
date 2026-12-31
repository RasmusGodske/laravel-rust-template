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

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn signing_in_goes_on_to_the_page_that_was_asked_for_and_nowhere_else(app: Application) {
    user_with_password("ada@example.com", false).await;
    let asked = "/app/oauth/authorize?client_id=abc&state=1";

    // A signed-out visitor is sent to sign in, and the page they asked for is kept in their session.
    let guest = app.get(asked).await;
    guest.assert_redirect_to("/auth/sign-in");
    let signed_in = app
        .post("/auth/sign-in/password")
        .with_cookies_from(&guest)
        .form([("email", "ada@example.com"), ("password", "correct horse battery")])
        .await;
    signed_in.assert_redirect_to(asked);

    // It is used once: the next sign-in goes to the front door.
    let again = app
        .post("/auth/sign-in/password")
        .with_cookies_from(&signed_in)
        .form([("email", "ada@example.com"), ("password", "correct horse battery")])
        .await;
    again.assert_redirect_to("/app");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_address_that_is_too_long_to_keep_is_not_kept_and_signing_in_goes_to_the_front_door(app: Application) {
    user_with_password("ada@example.com", false).await;
    let asked = format!("/app/cars?search={}", "a".repeat(3000));

    let guest = app.get(&asked).await;
    guest.assert_redirect_to("/auth/sign-in");
    let signed_in = app
        .post("/auth/sign-in/password")
        .with_cookies_from(&guest)
        .form([("email", "ada@example.com"), ("password", "correct horse battery")])
        .await;

    signed_in.assert_redirect_to("/app");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn only_a_page_asked_for_with_a_link_inside_the_app_is_kept(app: Application) {
    user_with_password("ada@example.com", false).await;

    // A form sent while signed out is not a page to go back to: a GET of it would not do what the form did.
    let posted = app.post("/app/cars").form([("name", "x")]).await;
    let after_a_post = app
        .post("/auth/sign-in/password")
        .with_cookies_from(&posted)
        .form([("email", "ada@example.com"), ("password", "correct horse battery")])
        .await;
    after_a_post.assert_redirect_to("/app");

    // The phone's own area has its own sign-in and is not kept for the web's.
    let phone = app.get("/mobile/app").await;
    let after_the_phone = app
        .post("/auth/sign-in/password")
        .with_cookies_from(&phone)
        .form([("email", "ada@example.com"), ("password", "correct horse battery")])
        .await;
    after_the_phone.assert_redirect_to("/app");
}

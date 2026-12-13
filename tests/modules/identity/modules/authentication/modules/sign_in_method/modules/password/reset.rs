use app::modules::identity::modules::testing::user_with_password;
use app::modules::support::modules::testing::link_sent_to;
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_reset_link_sets_a_new_password_once(app: Application) {
    user_with_password("ada@example.com", false).await;
    app.post("/auth/forgot-password")
        .form([("email", "ada@example.com")])
        .await;
    let link = link_sent_to("ada@example.com").await;
    let path = link
        .split_once("localhost")
        .map(|(_, rest)| rest.trim_start_matches(|c: char| c == ':' || c.is_ascii_digit()))
        .unwrap()
        .to_owned();

    app.post(&path)
        .form([("password", "a brand new password")])
        .await
        .assert_redirect_to("/auth/sign-in");
    let signed_in = app
        .post("/auth/sign-in/password")
        .form([("email", "ada@example.com"), ("password", "a brand new password")])
        .await;
    signed_in.assert_redirect_to("/app");

    // The link is spent.
    app.post(&path)
        .form([("password", "another password!")])
        .await
        .assert_session_has("status", "That link no longer works. Ask for a new one.");
}

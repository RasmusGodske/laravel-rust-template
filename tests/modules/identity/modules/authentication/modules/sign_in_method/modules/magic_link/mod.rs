mod needs_mail;

use app::modules::identity::modules::testing::user_with_password;
use app::modules::support::modules::testing::link_sent_to;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_magic_link_signs_in_once(app: Application) {
    user_with_password("ada@example.com", false).await;
    app.post("/auth/sign-in/magic-link")
        .form([("email", "ada@example.com")])
        .await;
    let link = link_sent_to("ada@example.com").await;
    let path = link
        .split_once("localhost")
        .map(|(_, rest)| rest.trim_start_matches(|c: char| c == ':' || c.is_ascii_digit()))
        .unwrap()
        .to_owned();

    // Opening the link only asks to confirm.
    app.get(&path).await.assert_ok();
    let used = app.post(&path).await;
    used.assert_redirect_to("/app");
    app.get("/app/cars").with_cookies_from(&used).await.assert_ok();

    // The same link does not work twice.
    let again = app.post(&path).await;
    again.assert_redirect_to("/auth/sign-in");
    app.get("/app/cars")
        .with_cookies_from(&again)
        .await
        .assert_redirect_to("/auth/sign-in");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_magic_link_expires(app: Application) {
    user_with_password("ada@example.com", false).await;
    app.post("/auth/sign-in/magic-link")
        .form([("email", "ada@example.com")])
        .await;
    let link = link_sent_to("ada@example.com").await;
    let path = link
        .split_once("localhost")
        .map(|(_, rest)| rest.trim_start_matches(|c: char| c == ':' || c.is_ascii_digit()))
        .unwrap()
        .to_owned();

    app.travel(16.minutes());
    app.post(&path).await.assert_redirect_to("/auth/sign-in");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn asking_for_a_link_gets_the_same_answer_for_known_and_unknown_emails(app: Application) {
    user_with_password("ada@example.com", false).await;
    let known = app
        .post("/auth/sign-in/magic-link")
        .form([("email", "ada@example.com")])
        .await;
    let unknown = app
        .post("/auth/sign-in/magic-link")
        .form([("email", "nobody@example.com")])
        .await;
    known.assert_redirect_to("/auth/sign-in");
    unknown.assert_redirect_to("/auth/sign-in");
    known.assert_session_has(
        "status",
        "If that email belongs to an account, a sign-in link is on its way.",
    );
    unknown.assert_session_has(
        "status",
        "If that email belongs to an account, a sign-in link is on its way.",
    );
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_page_that_confirms_a_link_renders(app: Application) {
    app.get("/auth/sign-in/magic-link/abc")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/magic_link/MagicLink");
}

mod modules;

use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

/// Every page shares the one-time message, signed in or not, and nothing about a person: that is each shell's own.
#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn every_page_shares_the_message_and_nothing_about_a_person(app: Application) {
    user_with_password("ada@example.com", false).await;
    let refused = app
        .post("/auth/sign-in/password")
        .form([("email", "ada@example.com"), ("password", "not-the-password")])
        .await;
    app.get("/auth/sign-in")
        .with_cookies_from(&refused)
        .await
        .assert_inertia()
        .equals("status", "That email and password do not match.")
        .missing("signed_in_as")
        .missing("navigation");
}

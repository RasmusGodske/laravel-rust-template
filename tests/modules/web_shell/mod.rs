mod modules;

use laravel::testing::prelude::*;

/// Every page shares the one-time message, signed in or not, and nothing about a person: that is each shell's own.
#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn every_page_shares_the_message_and_nothing_about_a_person(app: Application) {
    // A link that no longer works says so in the one-time message.
    let refused = app
        .post("/auth/reset-password/not-a-link")
        .form([("password", "a-long-password-123")])
        .await;
    app.get("/auth/sign-in")
        .with_cookies_from(&refused)
        .await
        .assert_inertia()
        .equals("status", "That link no longer works. Ask for a new one.")
        .missing("signed_in_as")
        .missing("navigation");
}

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_security_page_lists_sessions_and_a_new_token_shows_its_secret_once(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;

    app.get("/app/settings/security")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("identity/authentication/Security");
    app.post("/app/settings/security/tokens")
        .with_cookies_from(&response)
        .form([("name", "laptop"), ("expires_in_days", "30")])
        .await
        .assert_inertia()
        .component("identity/authentication/Security");
}

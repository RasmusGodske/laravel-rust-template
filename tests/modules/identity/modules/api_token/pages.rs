use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_person_makes_a_token_on_the_security_page_and_sees_its_secret_once(app: Application) {
    user_with_password("ada@example.com", false).await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.get("/app/settings/security")
        .with_cookies_from(&normal)
        .await
        .assert_inertia()
        .component("identity/authentication/Security");
    let made = app
        .post("/app/settings/security/tokens/create")
        .with_cookies_from(&normal)
        .form([("name", "ci"), ("expires_in_days", "30")])
        .await;
    made.assert_inertia().has("new_secret");
}

use app::modules::identity::modules::testing::{PASSWORD, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_phone_sign_in_is_a_public_web_page_in_the_mobile_shell(app: Application) {
    app.get("/mobile/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/MobileSignIn")
        .equals("shell.kind", "mobile")
        .equals("shell.signed_in_as", serde_json::Value::Null);
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_guest_on_the_phone_is_sent_to_the_phone_sign_in_not_the_desktop_one(app: Application) {
    app.get("/mobile/app/cars")
        .await
        .assert_redirect_to("/mobile/auth/sign-in");
    app.get("/mobile/app").await.assert_redirect_to("/mobile/auth/sign-in");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn signing_in_on_the_phone_lands_on_the_phone_and_signing_out_returns(app: Application) {
    user_with_password("ada@example.com", false).await;

    let wrong = app
        .post("/mobile/auth/sign-in/password")
        .form([("email", "ada@example.com"), ("password", "not-the-password")])
        .await;
    wrong.assert_redirect_to("/mobile/auth/sign-in");
    wrong.assert_invalid_messages(&[("password", "That email and password do not match.")]);

    let signed_in = app
        .post("/mobile/auth/sign-in/password")
        .form([("email", "ada@example.com"), ("password", PASSWORD)])
        .await;
    signed_in.assert_redirect_to("/mobile/app");

    app.get("/mobile/app/cars")
        .with_cookies_from(&signed_in)
        .await
        .assert_inertia()
        .component("car/MobileIndex")
        .equals("shell.kind", "mobile")
        .equals("shell.signed_in_as.email", "ada@example.com")
        .equals("shell.tabs.0.href", "/mobile/app/cars");

    let out = app.post("/mobile/app/sign-out").with_cookies_from(&signed_in).await;
    out.assert_redirect_to("/mobile/auth/sign-in");
}

mod needs_https;

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;
use serde_json::json;

use crate::identity::modules::authentication::modules::factor::modules::passkey::app_with_passkeys;
use crate::identity::modules::authentication::modules::factor::modules::passkey::authenticator::{
    Authenticator, ORIGIN, Quirks,
};

async fn with_a_passkey(app: &Application) -> Authenticator {
    let uuid = user_with_password("ada@example.com", false).await;
    let session = sign_in(app, "ada@example.com").await;
    let mut device = Authenticator::new(7);
    let options = app
        .post("/app/settings/security/factors/passkey/options")
        .with_cookies_from(&session)
        .await
        .json();
    let response = device.register(&options, &Quirks::default());
    app.post("/app/settings/security/factors/passkey")
        .with_cookies_from(&session)
        .json(json!({ "name": "phone", "credential": response }))
        .await
        .assert_ok();
    let _ = uuid;
    device
}

#[laravel::test(app = app_with_passkeys)]
async fn a_passkey_signs_in_with_no_email_and_counts_as_two_factors(app: Application) {
    let mut device = with_a_passkey(&app).await;
    let options = app.post("/auth/sign-in/passkey/options").await.json();
    let proof = device.assert(&options, &Quirks::default(), None);
    let response = app.post("/auth/sign-in/passkey").json(proof).await;
    response.assert_ok().assert_json_path("to", "/app");
    app.get("/app/cars").with_cookies_from(&response).await.assert_ok();

    let proven: Vec<i64> = laravel::db::table("user_sessions")
        .filter(laravel::db::col("method").eq("passkey"))
        .pluck("factors_proven")
        .await
        .unwrap();
    assert_eq!(proven, [2]);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_passkey_of_the_wrong_challenge_or_site_does_not_sign_in(app: Application) {
    let mut device = with_a_passkey(&app).await;
    let first = app.post("/auth/sign-in/passkey/options").await.json();
    let other = app.post("/auth/sign-in/passkey/options").await.json();
    // An answer to one challenge cannot be given with the other's signature: the challenge is inside the signed data.
    let mut proof = device.assert(&first, &Quirks::default(), None);
    proof["response"]["clientDataJSON"] =
        device.assert(&other, &Quirks::default(), None)["response"]["clientDataJSON"].clone();
    app.post("/auth/sign-in/passkey")
        .json(proof)
        .await
        .assert_unprocessable();

    let options = app.post("/auth/sign-in/passkey/options").await.json();
    let quirks = Quirks {
        origin: format!("{ORIGIN}.evil.example"),
        ..Quirks::default()
    };
    let proof = device.assert(&options, &quirks, None);
    app.post("/auth/sign-in/passkey")
        .json(proof)
        .await
        .assert_unprocessable();
    let sessions = laravel::db::table("user_sessions")
        .filter(laravel::db::col("method").eq("passkey"))
        .count()
        .await
        .unwrap();
    assert_eq!(sessions, 0);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_replayed_sign_in_and_a_copied_passkey_are_refused(app: Application) {
    let mut device = with_a_passkey(&app).await;
    let options = app.post("/auth/sign-in/passkey/options").await.json();
    let proof = device.assert(&options, &Quirks::default(), None);
    app.post("/auth/sign-in/passkey").json(proof.clone()).await.assert_ok();
    app.post("/auth/sign-in/passkey")
        .json(proof)
        .await
        .assert_unprocessable();

    let options = app.post("/auth/sign-in/passkey/options").await.json();
    let back = Quirks {
        counter: Some(0),
        ..Quirks::default()
    };
    let proof = device.assert(&options, &back, None);
    app.post("/auth/sign-in/passkey")
        .json(proof)
        .await
        .assert_unprocessable();
}

fn app_with_the_methods_but_not_the_passkey() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,magic_link")])
        .create()
}

#[laravel::test(app = app_with_the_methods_but_not_the_passkey)]
async fn passkeys_are_off_unless_switched_on(app: Application) {
    app.post("/auth/sign-in/passkey/options").await.assert_not_found();
}

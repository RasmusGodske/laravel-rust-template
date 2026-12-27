pub mod authenticator;

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use authenticator::{Authenticator, ORIGIN, PRESENT, Quirks};
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use serde_json::{Value, json};

pub fn app_with_passkeys() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("APP_URL", ORIGIN), ("AUTH_METHODS", "password,passkey")])
        .create()
}

const BEGIN: &str = "/app/settings/security/factors/passkey/options";
const CONFIRM: &str = "/app/settings/security/factors/passkey";

/// Registers a passkey for a signed-in person; returns the cookies' response and the authenticator.
pub async fn register(app: &Application, email: &str, seed: u8) -> (TestResponse, Authenticator) {
    let session = sign_in(app, email).await;
    let mut device = Authenticator::new(seed);
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    let response = device.register(&options, &Quirks::default());
    app.post(CONFIRM)
        .with_cookies_from(&session)
        .json(json!({ "name": "Ada's phone", "credential": response }))
        .await
        .assert_ok();
    (session, device)
}

async fn count(table: &str) -> u64 {
    laravel::db::table(table).count().await.unwrap()
}

#[laravel::test(app = app_with_passkeys)]
async fn registering_a_passkey_makes_a_factor_and_keeps_only_the_public_key(app: Application) {
    user_with_password("ada@example.com", false).await;
    register(&app, "ada@example.com", 7).await;
    assert_eq!(count("factors").await, 1);
    assert_eq!(count("passkey_credentials").await, 1);
    let kinds: Vec<String> = laravel::db::table("factors").pluck("kind").await.unwrap();
    let names: Vec<String> = laravel::db::table("factors").pluck("name").await.unwrap();
    assert_eq!(kinds, ["passkey"]);
    assert_eq!(names, ["Ada's phone"]);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_challenge_is_stored_only_as_a_hash(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    let stored: Vec<String> = laravel::db::table("passkey_challenges")
        .pluck("challenge")
        .await
        .unwrap();
    assert_eq!(stored.len(), 1);
    // A SHA-256 hash in hex, and not the random value the browser was given.
    assert_eq!(stored[0].len(), 64);
    assert!(!options.to_string().contains(&stored[0]));
}

async fn try_register(app: &Application, quirks: Quirks) -> TestResponse {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(app, "ada@example.com").await;
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    let response = Authenticator::new(7).register(&options, &quirks);
    app.post(CONFIRM)
        .with_cookies_from(&session)
        .json(json!({ "name": "x", "credential": response }))
        .await
}

#[laravel::test(app = app_with_passkeys)]
async fn a_registration_for_another_site_is_refused(app: Application) {
    let quirks = Quirks {
        origin: "https://evil.example".to_owned(),
        ..Quirks::default()
    };
    try_register(&app, quirks).await.assert_unprocessable();
    assert_eq!(count("factors").await, 0);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_registration_without_user_verification_is_refused(app: Application) {
    let quirks = Quirks {
        flags: PRESENT,
        ..Quirks::default()
    };
    try_register(&app, quirks).await.assert_unprocessable();
    assert_eq!(count("passkey_credentials").await, 0);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_registration_cannot_be_sent_twice(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    let response = Authenticator::new(7).register(&options, &Quirks::default());
    let body: Value = json!({ "name": "x", "credential": response });
    app.post(CONFIRM)
        .with_cookies_from(&session)
        .json(body.clone())
        .await
        .assert_ok();
    app.post(CONFIRM)
        .with_cookies_from(&session)
        .json(body)
        .await
        .assert_forbidden();
    assert_eq!(count("factors").await, 1);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_second_passkey_asks_the_person_to_verify_first(app: Application) {
    user_with_password("ada@example.com", false).await;
    let (session, _) = register(&app, "ada@example.com", 7).await;
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    let response = Authenticator::new(9).register(&options, &Quirks::default());
    app.post(CONFIRM)
        .with_cookies_from(&session)
        .json(json!({ "name": "laptop", "credential": response }))
        .await
        .assert_forbidden();

    // Proving the first passkey counts as the verification.
    let mut first = Authenticator::new(7);
    let challenge = app
        .post("/app/settings/security/factors/passkey/verify/options")
        .with_cookies_from(&session)
        .await
        .json();
    let proof = first.assert(&challenge, &Quirks::default(), None);
    app.post("/app/settings/security/factors/passkey/verify")
        .with_cookies_from(&session)
        .json(proof)
        .await
        .assert_json_path("verified", true);
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    let response = Authenticator::new(9).register(&options, &Quirks::default());
    app.post(CONFIRM)
        .with_cookies_from(&session)
        .json(json!({ "name": "laptop", "credential": response }))
        .await
        .assert_ok();
    assert_eq!(count("factors").await, 2);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_counter_that_goes_back_is_a_copied_passkey(app: Application) {
    user_with_password("ada@example.com", false).await;
    let (session, mut device) = register(&app, "ada@example.com", 7).await;
    let verify = "/app/settings/security/factors/passkey/verify";
    let challenge = |_: ()| app.post(format!("{verify}/options")).with_cookies_from(&session);

    let options = challenge(()).await.json();
    let first = Quirks {
        counter: Some(5),
        ..Quirks::default()
    };
    let proof = device.assert(&options, &first, None);
    app.post(verify)
        .with_cookies_from(&session)
        .json(proof)
        .await
        .assert_json_path("verified", true);

    let options = challenge(()).await.json();
    let back = Quirks {
        counter: Some(3),
        ..Quirks::default()
    };
    let proof = device.assert(&options, &back, None);
    app.post(verify)
        .with_cookies_from(&session)
        .json(proof)
        .await
        .assert_json_path("verified", false);
    let failed = laravel::db::table("factor_uses")
        .filter(laravel::db::col("outcome").eq("failed"))
        .count()
        .await
        .unwrap();
    assert_eq!(failed, 1);
}

#[laravel::test(app = app_with_passkeys)]
async fn a_replayed_or_unverified_assertion_does_not_prove_anything(app: Application) {
    user_with_password("ada@example.com", false).await;
    let (session, mut device) = register(&app, "ada@example.com", 7).await;
    let verify = "/app/settings/security/factors/passkey/verify";
    let options = app
        .post(format!("{verify}/options"))
        .with_cookies_from(&session)
        .await
        .json();
    let proof = device.assert(&options, &Quirks::default(), None);
    app.post(verify)
        .with_cookies_from(&session)
        .json(proof.clone())
        .await
        .assert_json_path("verified", true);
    // The same answer again: the challenge is used up.
    app.post(verify)
        .with_cookies_from(&session)
        .json(proof)
        .await
        .assert_json_path("verified", false);

    let options = app
        .post(format!("{verify}/options"))
        .with_cookies_from(&session)
        .await
        .json();
    let no_uv = Quirks {
        flags: PRESENT,
        ..Quirks::default()
    };
    let proof = device.assert(&options, &no_uv, None);
    app.post(verify)
        .with_cookies_from(&session)
        .json(proof)
        .await
        .assert_json_path("verified", false);
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_passkey_must_be_findable_with_no_address_only_when_the_caller_says_it_signs_in(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let selection = |options: Value| options["publicKey"]["authenticatorSelection"]["residentKey"].clone();

    let plain = app.post(BEGIN).with_cookies_from(&session).await.json();
    assert_eq!(selection(plain), "preferred");
    let to_sign_in_with = app
        .post(BEGIN)
        .with_cookies_from(&session)
        .json(json!({ "discoverable": true }))
        .await
        .json();
    assert_eq!(selection(to_sign_in_with), "required");
    // User verification is required either way: a passkey as the only step counts as two factors only with it.
    let options = app.post(BEGIN).with_cookies_from(&session).await.json();
    assert_eq!(
        options["publicKey"]["authenticatorSelection"]["userVerification"],
        "required"
    );
}

use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::CurrentSession;
use app::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::{
    AuthenticatorCodeSetup, AuthenticatorCodeSetupCreationOnBehalfService, AuthenticatorCodeVerifyUpdateOnBehalfService,
};
use app::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorUpdateOnBehalfService,
};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use hmac::{Hmac, KeyInit, Mac};
use laravel::str::Uuid;
use laravel::testing::prelude::*;
use sha1::Sha1;

/// What the person's app shows for a secret at a time step, computed the standard's way with nothing from the app.
fn code_for(secret: &str, step: i64) -> String {
    let mut key = Vec::new();
    let (mut buffer, mut bits) = (0u32, 0u32);
    for letter in secret.bytes() {
        let value = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
            .iter()
            .position(|l| *l == letter)
            .unwrap() as u32;
        buffer = (buffer << 5) | value;
        bits += 5;
        if bits >= 8 {
            key.push((buffer >> (bits - 8)) as u8);
            bits -= 8;
            buffer &= (1 << bits) - 1;
        }
    }
    let mut mac = <Hmac<Sha1> as KeyInit>::new_from_slice(&key).unwrap();
    Mac::update(&mut mac, &(step as u64).to_be_bytes());
    let digest = mac.finalize().into_bytes();
    let offset = (digest[19] & 0x0f) as usize;
    let binary = u32::from_be_bytes([
        digest[offset] & 0x7f,
        digest[offset + 1],
        digest[offset + 2],
        digest[offset + 3],
    ]);
    format!("{:06}", binary % 1_000_000)
}

fn now_step() -> i64 {
    laravel::now().timestamp().as_second() / 30
}

fn ctx() -> FactorContext {
    FactorContext::default()
}

async fn begun(email: &str) -> (Actor, Uuid, AuthenticatorCodeSetup) {
    let user_id = user_with_password(email, false).await;
    let actor = Actor::user(user_id);
    let setup = AuthenticatorCodeSetupCreationOnBehalfService::new(&actor)
        .begin()
        .await
        .unwrap();
    (actor, user_id, setup)
}

async fn confirmed(email: &str) -> (Actor, Uuid, AuthenticatorCodeSetup) {
    let (actor, user_id, setup) = begun(email).await;
    let code = code_for(&setup.secret, now_step());
    AuthenticatorCodeSetupCreationOnBehalfService::new(&actor)
        .confirm(None, &ctx(), &code)
        .await
        .unwrap();
    (actor, user_id, setup)
}

async fn count(table: &str) -> u64 {
    laravel::db::table(table).count().await.unwrap()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn setup_shows_the_secret_as_an_address_and_a_picture_and_stores_it_encrypted(_app: Application) {
    let (_, _, setup) = begun("ada@example.com").await;
    assert!(setup.otpauth_uri.starts_with("otpauth://totp/"));
    assert!(setup.otpauth_uri.contains(&format!("secret={}", setup.secret)));
    assert!(setup.otpauth_uri.contains("ada%40example.com"));
    assert!(setup.qr_svg.contains("<svg"));

    let stored = laravel::db::table("authenticator_secrets")
        .pluck::<String>("secret_encrypted")
        .await
        .unwrap()
        .remove(0);
    assert!(!stored.is_empty());
    assert!(!stored.contains(&setup.secret));
    assert_eq!(laravel::crypt::decrypt_string(&stored).unwrap(), setup.secret);
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_wrong_code_makes_no_factor_and_the_right_one_does(_app: Application) {
    let (actor, _, setup) = begun("ada@example.com").await;
    let service = AuthenticatorCodeSetupCreationOnBehalfService::new(&actor);
    assert!(matches!(
        service.confirm(None, &ctx(), "000000").await,
        Err(FactorError::Invalid)
    ));
    assert_eq!(count("factors").await, 0);

    service
        .confirm(None, &ctx(), &code_for(&setup.secret, now_step()))
        .await
        .unwrap();
    assert_eq!(count("factors").await, 1);
    let confirmed = laravel::db::table("authenticator_secrets")
        .pluck::<bool>("confirmed")
        .await
        .unwrap()
        .remove(0);
    assert!(confirmed);
    // One failed and one successful use, in the one shared record.
    assert_eq!(count("factor_uses").await, 2);
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_code_works_once_and_an_older_step_never(_app: Application) {
    let (actor, _, setup) = confirmed("ada@example.com").await;
    let verify = AuthenticatorCodeVerifyUpdateOnBehalfService::new(&actor);
    // The set-up used this step: the same code again is a replay.
    assert!(
        !verify
            .verify(&ctx(), &code_for(&setup.secret, now_step()))
            .await
            .unwrap()
    );
    // The next step's code is one step of drift ahead: accepted once.
    let next = code_for(&setup.secret, now_step() + 1);
    assert!(verify.verify(&ctx(), &next).await.unwrap());
    assert!(!verify.verify(&ctx(), &next).await.unwrap());
    // And now an earlier step is a replay too.
    assert!(
        !verify
            .verify(&ctx(), &code_for(&setup.secret, now_step() - 1))
            .await
            .unwrap()
    );
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn five_wrong_codes_lock_the_person_out(_app: Application) {
    let (actor, _, setup) = confirmed("ada@example.com").await;
    let verify = AuthenticatorCodeVerifyUpdateOnBehalfService::new(&actor);
    for _ in 0..5 {
        assert!(!verify.verify(&ctx(), "123456").await.unwrap());
    }
    let locked = verify.verify(&ctx(), &code_for(&setup.secret, now_step() + 1)).await;
    match locked {
        Err(FactorError::Refused(refusal)) => assert_eq!(refusal.reason_key, "factor.too_many_tries"),
        other => panic!("expected a lock-out, got {other:?}"),
    }
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn retiring_the_factor_blanks_its_secret(_app: Application) {
    let (actor, _, setup) = confirmed("ada@example.com").await;
    let session = CurrentSession {
        id: laravel::str::uuid(),
        signed_in_at: laravel::now().into(),
        factors_proven: 2,
    };
    let factor_id: Uuid = laravel::db::table("factors")
        .pluck::<String>("id")
        .await
        .unwrap()
        .remove(0)
        .parse()
        .unwrap();
    FactorUpdateOnBehalfService::new(&actor)
        .retire_own(&session, factor_id)
        .await
        .unwrap();

    // The secret is replaced by an encrypted empty value: nothing of it is left to read, and no code proves anything.
    let verify = AuthenticatorCodeVerifyUpdateOnBehalfService::new(&actor);
    assert!(
        !verify
            .verify(&ctx(), &code_for(&setup.secret, now_step() + 1))
            .await
            .unwrap()
    );
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_set_up_endpoint_needs_a_signed_in_person(app: Application) {
    app.post("/app/settings/security/factors/authenticator-code")
        .await
        .assert_redirect_to("/auth/sign-in");
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    let begun = app
        .post("/app/settings/security/factors/authenticator-code")
        .with_cookies_from(&response)
        .await;
    begun.assert_ok();
    assert!(begun.text().contains("otpauth://totp/"));
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn confirming_an_authenticator_app_from_the_security_page_leads_back_to_the_page_of_ways_to_sign_in(
    app: Application,
) {
    let (_, user_id, setup) = begun("ada@example.com").await;
    let response = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/security/factors/authenticator-code/confirm")
        .with_cookies_from(&response)
        .form([("code", code_for(&setup.secret, now_step()))])
        .await
        .assert_redirect_to("/app/settings/security/factors");
    assert!(
        laravel::db::table("authenticator_secrets")
            .filter(laravel::db::col("user_id").eq(user_id))
            .pluck::<bool>("confirmed")
            .await
            .unwrap()
            .contains(&true)
    );
}

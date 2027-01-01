//! The flow against a test provider: discovery and the token endpoint are faked, and the ID token is made by the test with the nonce the visitor was sent
//! out with. No outside service is called.

use std::sync::{Arc, Mutex};

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::http::client::{self, HttpFake};
use laravel::testing::prelude::*;
use serde_json::json;

const ISSUER: &str = "https://idp.example.com";
const CLIENT_ID: &str = "app-test-client";

/// One provider, `staff`, set by the deployment, and OpenID Connect the only way in, going straight there.
fn app_with_only_the_provider() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            // Sign-up is open, and still nobody signs up: with only a provider on, accounts are made at the first sign-in.
            ("AUTH_SIGN_UP", "open"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_STAFF_ADMIN_GROUP", "app-admins"),
            ("OIDC_GO_STRAIGHT", "true"),
        ])
        .create()
}

/// What the test provider will say the next person is.
#[derive(Clone)]
struct Claims(Arc<Mutex<serde_json::Value>>);

fn id_token(claims: &serde_json::Value) -> String {
    let part = |value: &serde_json::Value| URL_SAFE_NO_PAD.encode(value.to_string());
    format!("{}.{}.not-checked", part(&json!({ "alg": "RS256" })), part(claims))
}

/// The provider: its configuration, and a token endpoint that answers with an ID token for whatever `claims` holds. The nonce is filled in from the
/// address the visitor was sent to.
fn provider(claims: &Claims, nonce: &Arc<Mutex<String>>) -> HttpFake {
    provider_with_user_info(claims, nonce, json!({ "sub": "nobody-in-particular" }))
}

/// The same provider, whose user-info endpoint answers with `info`.
fn provider_with_user_info(claims: &Claims, nonce: &Arc<Mutex<String>>, info: serde_json::Value) -> HttpFake {
    let (claims, nonce) = (claims.clone(), nonce.clone());
    client::fake()
        .with("idp.example.com/userinfo", info)
        .with(
            "idp.example.com/.well-known/openid-configuration",
            json!({
                "issuer": ISSUER,
                "authorization_endpoint": "https://idp.example.com/authorize",
                "token_endpoint": "https://idp.example.com/token",
                "userinfo_endpoint": "https://idp.example.com/userinfo",
            }),
        )
        .with("idp.example.com/token", move |_request: &client::Request| {
            let mut all = claims.0.lock().unwrap().clone();
            for (name, value) in [
                ("iss", json!(ISSUER)),
                ("aud", json!(CLIENT_ID)),
                ("exp", json!(laravel::now().timestamp().as_second() + 600)),
            ] {
                if all.get(name).is_none() {
                    all[name] = value;
                }
            }
            if all.get("nonce").is_none() {
                all["nonce"] = json!(nonce.lock().unwrap().clone());
            }
            json!({ "access_token": "an-access-token", "id_token": id_token(&all) })
        })
}

fn query_of(location: &str, name: &str) -> String {
    location
        .split_once('?')
        .map(|(_, query)| query)
        .unwrap_or_default()
        .split('&')
        .find_map(|pair| pair.strip_prefix(&format!("{name}=")))
        .unwrap_or_default()
        .to_owned()
}

/// Sends the visitor out to the provider with this key and brings them back with a code and the state they were sent with (or another).
async fn sign_in_through(
    app: &Application,
    key: &str,
    nonce: &Arc<Mutex<String>>,
    with_state: Option<&str>,
) -> laravel::testing::TestResponse {
    let out = app.get(format!("/auth/sign-in/oidc/{key}")).await;
    let location = out.header("location").expect("sent to the provider").to_owned();
    assert!(location.starts_with("https://idp.example.com/authorize?"), "{location}");
    for required in [
        "response_type=code",
        // So that a provider that gives refresh tokens gives one, to ask later whether the person may still sign in.
        "offline_access",
        "code_challenge_method=S256",
        &format!("client_id={CLIENT_ID}"),
    ] {
        assert!(location.contains(required), "{required} is not in {location}");
    }
    *nonce.lock().unwrap() = query_of(&location, "nonce");
    let state = with_state.map_or_else(|| query_of(&location, "state"), str::to_owned);
    app.get(format!("/auth/sign-in/oidc/{key}/callback?code=the-code&state={state}"))
        .with_cookies_from(&out)
        .await
}

fn ada() -> serde_json::Value {
    json!({ "sub": "idp-user-1", "name": "Ada Lovelace", "email": "ada@example.com", "email_verified": true, "groups": ["app-admins", "staff"] })
}

#[laravel::test(app = app_with_only_the_provider)]
async fn the_account_is_made_at_the_first_sign_in_and_the_admin_group_decides_who_is_an_admin_at_every_one(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider(&claims, &nonce);
    // Somebody else is an admin already, so that the person can lose the flag later.
    user_with_password("root@example.com", true).await;

    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    // The token was asked for with the client's secret and the verifier of the challenge; they are in no response.
    http.assert_sent(|request| {
        request.url() == "https://idp.example.com/token"
            && String::from_utf8_lossy(request.body()).contains("client_secret=test-client-secret")
            && String::from_utf8_lossy(request.body()).contains("code_verifier=")
    });
    let user = || laravel::db::table("users").filter(laravel::db::col("email").eq("ada@example.com"));
    assert_eq!(user().pluck::<String>("name").await?, ["Ada Lovelace"]);
    assert_eq!(
        user().pluck::<bool>("is_admin").await?,
        [true],
        "in the admin group: an admin"
    );
    // The link hangs on the provider's key.
    let links: Vec<String> = laravel::db::table("oidc_sign_ins").pluck("provider").await?;
    assert_eq!(links, ["staff"]);
    // The link is in the activity of the provider, by the person's id and never an email.
    let entries: Vec<String> = laravel::db::table("activity_entries").pluck("event_key").await?;
    assert!(
        entries.iter().any(|entry| entry == "oidc.person_linked"),
        "the link is not in the activity: {entries:?}"
    );

    // The next sign-in is the same person, and the group is read again: out of it, no longer an admin.
    *claims.0.lock().unwrap() = json!({ "sub": "idp-user-1", "name": "Ada Lovelace", "email": "ada@example.com", "email_verified": true, "groups": ["staff"] });
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    assert_eq!(user().count().await?, 1);
    assert_eq!(
        user().pluck::<bool>("is_admin").await?,
        [false],
        "out of the admin group: not an admin"
    );
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider)]
async fn what_the_id_token_leaves_out_is_read_from_the_user_info_endpoint_of_the_same_person_only(
    app: Application,
) -> laravel::Result<()> {
    // The ID token says who the person is and nothing else: no email, no groups.
    let claims = Claims(Arc::new(Mutex::new(json!({ "sub": "idp-user-1" }))));
    let nonce = Arc::new(Mutex::new(String::new()));

    // The user-info endpoint answers for somebody else: it is not believed, and nobody is signed in.
    let other = provider_with_user_info(
        &claims,
        &nonce,
        json!({ "sub": "idp-user-9", "name": "Mallory", "email": "mallory@example.com", "email_verified": true, "groups": ["app-admins"] }),
    );
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/auth/sign-in");
    assert_eq!(laravel::db::table("users").count().await?, 0);
    drop(other);

    // It answers for the same person: the email, the name and the groups come from it, and the group makes them an admin.
    let _http = provider_with_user_info(
        &claims,
        &nonce,
        json!({ "sub": "idp-user-1", "name": "Ada Lovelace", "email": "ada@example.com", "email_verified": true, "groups": ["app-admins"] }),
    );
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    let user = laravel::db::table("users").filter(laravel::db::col("email").eq("ada@example.com"));
    assert_eq!(user.pluck::<bool>("is_admin").await?, [true]);
    Ok(())
}

/// Sign-up is closed (the default): an admin makes or invites every account.
fn app_with_only_the_provider_and_invitations() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
        ])
        .create()
}

/// Anyone may sign up with a password, and there are two providers too.
fn app_with_open_sign_up_a_password_and_two_providers() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password"),
            ("AUTH_SIGN_UP", "both"),
            ("OIDC_PROVIDERS", "staff,partners"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_PARTNERS_ISSUER", ISSUER),
            ("OIDC_PARTNERS_CLIENT_ID", CLIENT_ID),
            ("OIDC_PARTNERS_CLIENT_SECRET", "test-client-secret"),
        ])
        .create()
}

#[laravel::test(app = app_with_open_sign_up_a_password_and_two_providers)]
async fn an_account_with_a_password_of_its_own_is_not_taken_over_by_an_email_alone_but_one_a_provider_vouched_for_is_linked(
    app: Application,
) -> laravel::Result<()> {
    // Somebody signed up with Ada's email and a password of their own.
    user_with_password("ada@example.com", false).await;
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    let ada_rows = || laravel::db::table("users").filter(laravel::db::col("email").eq("ada@example.com"));

    // Ada signs in through the provider with the verified email: the account is not linked to her, and nobody is signed in.
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/auth/sign-in");
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 0);
    assert_eq!(ada_rows().count().await?, 1);

    // Another person, through a provider, makes an account; the same email through a second provider is linked to it: a provider vouched for it.
    *claims.0.lock().unwrap() = json!({ "sub": "grace-1", "name": "Grace Hopper", "email": "grace@example.com", "email_verified": true, "groups": [] });
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    // She has set a password of her own since: the account is still hers, because a provider vouched for it before.
    let grace_id: String = laravel::db::table("users")
        .filter(laravel::db::col("email").eq("grace@example.com"))
        .pluck("id")
        .await?
        .remove(0);
    app::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordSignInUpdateService::set(
        grace_id.parse().unwrap(),
        "a-password-of-her-own-1",
    )
    .await
    .unwrap();
    *claims.0.lock().unwrap() = json!({ "sub": "grace-2", "name": "Grace Hopper", "email": "grace@example.com", "email_verified": true, "groups": [] });
    sign_in_through(&app, "partners", &nonce, None)
        .await
        .assert_redirect_to("/app");
    let grace = laravel::db::table("users").filter(laravel::db::col("email").eq("grace@example.com"));
    assert_eq!(grace.count().await?, 1);
    let mut links: Vec<String> = laravel::db::table("oidc_sign_ins").pluck("provider").await?;
    links.sort();
    assert_eq!(links, ["partners", "staff"]);
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider_and_invitations)]
async fn an_account_an_admin_invited_with_no_credential_is_linked_by_the_verified_email(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::actor::Actor;
    use app::modules::identity::modules::authentication::modules::sign_in_method::RegistrationCreationOnBehalfService;
    let admin = user_with_password("root@example.com", true).await;
    // The admin invites Ada: she has no password and no way in but the provider.
    RegistrationCreationOnBehalfService::new(&Actor::user(admin))
        .invite(serde_json::from_value(json!({ "name": "Ada", "email": "ada@example.com" })).unwrap())
        .await
        .unwrap();
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);

    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 1);
    let ada_rows = laravel::db::table("users").filter(laravel::db::col("email").eq("ada@example.com"));
    assert_eq!(ada_rows.count().await?, 1, "the invited account, not a second one");
    Ok(())
}

fn app_with_two_providers() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            ("OIDC_PROVIDERS", "staff,partners"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_PARTNERS_ISSUER", ISSUER),
            ("OIDC_PARTNERS_CLIENT_ID", CLIENT_ID),
            ("OIDC_PARTNERS_CLIENT_SECRET", "test-client-secret"),
        ])
        .create()
}

#[laravel::test(app = app_with_two_providers)]
async fn a_sign_in_started_at_one_provider_is_not_finished_by_the_callback_of_another(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);

    // The visitor is sent to `staff`, and a response comes back at the callback of `partners` with the right state: nobody is signed in.
    let out = app.get("/auth/sign-in/oidc/staff").await;
    let location = out.header("location").expect("sent to the provider").to_owned();
    *nonce.lock().unwrap() = query_of(&location, "nonce");
    let state = query_of(&location, "state");
    app.get(format!(
        "/auth/sign-in/oidc/partners/callback?code=the-code&state={state}"
    ))
    .with_cookies_from(&out)
    .await
    .assert_redirect_to("/auth/sign-in");
    assert_eq!(laravel::db::table("users").count().await?, 0);
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider)]
async fn the_last_active_admin_keeps_the_flag_when_the_providers_groups_say_otherwise(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    let admin = || laravel::db::table("users").filter(laravel::db::col("email").eq("ada@example.com"));

    // The first person in the admin group makes the account, and is the only admin there is.
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    assert_eq!(admin().pluck::<bool>("is_admin").await?, [true]);
    // The provider then says they are not in the group: they still sign in, and keep the flag, since nobody else is an admin.
    *claims.0.lock().unwrap() = json!({ "sub": "idp-user-1", "name": "Ada Lovelace", "email": "ada@example.com", "email_verified": true, "groups": ["staff"] });
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    assert_eq!(
        admin().pluck::<bool>("is_admin").await?,
        [true],
        "the last admin keeps the flag"
    );
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider)]
async fn a_state_that_is_not_this_visitors_a_token_of_another_nonce_issuer_client_or_time_and_an_unverified_email_sign_nobody_in(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(
        json!({ "sub": "idp-user-2", "name": "Mallory", "email": "mallory@example.com", "email_verified": true, "groups": [] }),
    )));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);

    sign_in_through(&app, "staff", &nonce, Some("a-state-from-somewhere-else"))
        .await
        .assert_redirect_to("/auth/sign-in");
    claims.0.lock().unwrap()["nonce"] = json!("a-nonce-of-another-visit");
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/auth/sign-in");
    claims.0.lock().unwrap().as_object_mut().unwrap().remove("nonce");
    for (claim, value) in [
        ("iss", json!("https://impostor.example.com")),
        ("aud", json!("another-client")),
        ("exp", json!(laravel::now().timestamp().as_second() - 60)),
    ] {
        claims.0.lock().unwrap()[claim] = value;
        sign_in_through(&app, "staff", &nonce, None)
            .await
            .assert_redirect_to("/auth/sign-in");
        claims.0.lock().unwrap().as_object_mut().unwrap().remove(claim);
    }
    app.get("/auth/sign-in/oidc/staff/callback?code=x&state=y")
        .await
        .assert_redirect_to("/auth/sign-in");
    // An email the provider has not verified makes no account.
    claims.0.lock().unwrap()["email_verified"] = json!(false);
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/auth/sign-in");
    // A key nobody has is not a provider.
    app.get("/auth/sign-in/oidc/nobody").await.assert_not_found();
    assert_eq!(laravel::db::table("users").count().await?, 0);
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider)]
async fn with_exactly_one_provider_as_the_only_way_in_the_sign_in_page_goes_straight_there_nobody_signs_up_and_a_cancel_is_told(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_redirect_to("/auth/sign-in/oidc/staff");
    // No sign-up page, and no button to it: a person gets their account at the first sign-in.
    app.get("/auth/sign-up").await.assert_not_found();
    // At the provider the person cancelled: they come back without a code, and the sign-in page says so (it does not send them round again).
    let out = app.get("/auth/sign-in/oidc/staff").await;
    let cancelled = app
        .get("/auth/sign-in/oidc/staff/callback")
        .with_cookies_from(&out)
        .await;
    cancelled.assert_redirect_to("/auth/sign-in");
    cancelled.assert_session_has("status", "The sign-in was cancelled at the provider.");
    app.get("/auth/sign-in")
        .with_cookies_from(&cancelled)
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn");
    Ok(())
}

fn app_with_two_providers_and_no_password() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            ("OIDC_PROVIDERS", "staff,partners"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_PARTNERS_NAME", "Partners"),
            ("OIDC_PARTNERS_ISSUER", ISSUER),
            ("OIDC_PARTNERS_CLIENT_ID", CLIENT_ID),
            ("OIDC_PARTNERS_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_GO_STRAIGHT", "true"),
        ])
        .create()
}

#[laravel::test(app = app_with_two_providers_and_no_password)]
async fn with_two_providers_and_nothing_else_the_sign_in_page_does_not_go_straight_and_offers_both(
    app: Application,
) -> laravel::Result<()> {
    let page = app.get("/auth/sign-in").await;
    page.assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn")
        .equals("ways.0.key", "oidc")
        .equals("ways.0.data.buttons.0.label", "Staff")
        .equals("ways.0.data.buttons.1.label", "Partners");
    Ok(())
}

fn app_with_one_provider_and_a_password() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_GO_STRAIGHT", "true"),
        ])
        .create()
}

#[laravel::test(app = app_with_one_provider_and_a_password)]
async fn with_one_provider_and_a_password_too_the_sign_in_page_does_not_go_straight(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn")
        .equals("ways.1.key", "oidc")
        .equals("ways.1.data.buttons.0.label", "Staff");
    Ok(())
}

fn app_with_two_providers_and_passwords() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password,oidc"),
            ("OIDC_PROVIDERS", "staff,partners"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_PARTNERS_NAME", "Partners"),
            ("OIDC_PARTNERS_ISSUER", ISSUER),
            ("OIDC_PARTNERS_CLIENT_ID", CLIENT_ID),
            ("OIDC_PARTNERS_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_GO_STRAIGHT", "true"),
        ])
        .create()
}

#[laravel::test(app = app_with_two_providers_and_passwords)]
async fn the_sign_in_page_has_a_button_for_each_provider_never_goes_straight_with_two_and_one_person_through_two_providers_is_one_account(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);

    let page = app.get("/auth/sign-in").await;
    page.assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn")
        .equals("ways.1.key", "oidc")
        .has_count("ways.1.data.buttons", 3)
        .equals("ways.1.data.buttons.0.label", "Staff")
        .equals("ways.1.data.buttons.0.href", "/auth/sign-in/oidc/staff")
        .equals("ways.1.data.buttons.1.label", "Partners")
        // The fake provider of development is the last; it is not a provider and does not count for going straight.
        .equals("ways.1.data.buttons.2.label", "dev");

    // The same verified email through the two providers: the first makes the account, the second is linked to it.
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    *claims.0.lock().unwrap() = json!({ "sub": "partner-7", "name": "Ada L.", "email": "ada@example.com", "email_verified": true, "groups": [] });
    sign_in_through(&app, "partners", &nonce, None)
        .await
        .assert_redirect_to("/app");
    assert_eq!(laravel::db::table("users").count().await?, 1);
    let mut links: Vec<String> = laravel::db::table("oidc_sign_ins").pluck("provider").await?;
    links.sort();
    assert_eq!(links, ["partners", "staff"]);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_provider_whose_token_endpoint_is_not_the_issuers_is_not_sent_the_secret_or_the_code(
    app: Application,
) -> laravel::Result<()> {
    let admin = sign_in_admin(&app).await;
    let http = client::fake()
        .with(
            "odd.example.com/.well-known/openid-configuration",
            json!({
                "issuer": "https://odd.example.com",
                "authorization_endpoint": "https://odd.example.com/authorize",
                "token_endpoint": "https://elsewhere.example.net/token",
            }),
        )
        .with("*", 200);
    // A provider an admin added, and OpenID Connect on: its configuration points the token endpoint at another host, so the visitor is not even sent out.
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form([
            ("key", "odd"),
            ("label", "Odd"),
            ("issuer", "https://odd.example.com"),
            ("client_id", CLIENT_ID),
            ("client_secret", "test-client-secret"),
        ])
        .await
        .assert_redirect();
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form([("methods", "password,oidc")])
        .await;
    app.get("/auth/sign-in/oidc/odd").await.assert_invalid_messages(&[(
        "provider",
        "Odd cannot be reached right now. Try again, or use another way.",
    )]);
    http.assert_not_sent(|request| request.url().contains("elsewhere.example.net"));
    Ok(())
}

/// A provider an admin added, whose configuration is the document `discovery` says; the visitor is sent out only if it is a sound one.
async fn add_a_provider_with_this_configuration(
    app: &Application,
    issuer: &str,
    discovery: serde_json::Value,
) -> client::HttpFake {
    let admin = sign_in_admin(app).await;
    let address = format!(
        "{}/.well-known/openid-configuration",
        issuer.trim_start_matches("https://").trim_start_matches("http://")
    );
    let http = client::fake().with(address.as_str(), discovery).with("*", 200);
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form([
            ("key", "odd"),
            ("label", "Odd"),
            ("issuer", issuer),
            ("client_id", CLIENT_ID),
            ("client_secret", "test-client-secret"),
        ])
        .await
        .assert_redirect();
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form([("methods", "password,oidc")])
        .await;
    http
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_configuration_that_names_another_issuer_is_not_believed_and_the_visitor_is_not_sent_out(
    app: Application,
) -> laravel::Result<()> {
    let http = add_a_provider_with_this_configuration(
        &app,
        "https://odd.example.com",
        json!({
            "issuer": "https://impostor.example.com",
            "authorization_endpoint": "https://odd.example.com/authorize",
            "token_endpoint": "https://odd.example.com/token",
        }),
    )
    .await;
    app.get("/auth/sign-in/oidc/odd").await.assert_invalid_messages(&[(
        "provider",
        "Odd cannot be reached right now. Try again, or use another way.",
    )]);
    http.assert_not_sent(|request| request.url().contains("/token"));
    Ok(())
}

async fn sign_in_admin(app: &Application) -> laravel::testing::TestResponse {
    user_with_password("root@example.com", true).await;
    sign_in(app, "root@example.com").await
}

/// What the provider answers when the refresh token is used: a status and a body.
#[derive(Clone)]
struct RefreshAnswer(Arc<Mutex<(u16, serde_json::Value)>>);

/// The provider as above, which also hands out a refresh token at sign-in and answers the use of it as `answer` says.
fn provider_that_can_be_asked_again(claims: &Claims, nonce: &Arc<Mutex<String>>, answer: &RefreshAnswer) -> HttpFake {
    let (claims, nonce, answer) = (claims.clone(), nonce.clone(), answer.clone());
    // Each sign-in gets a token of its own from the provider: the first is `refresh-1`, a later one `refresh-again-<n>`.
    let signed_in_times = Arc::new(Mutex::new(0_u32));
    client::fake()
        .with(
            "idp.example.com/.well-known/openid-configuration",
            json!({
                "issuer": ISSUER,
                "authorization_endpoint": "https://idp.example.com/authorize",
                "token_endpoint": "https://idp.example.com/token",
                // As in every provider of this file: what the flow found out about an issuer is kept for the whole run.
                "userinfo_endpoint": "https://idp.example.com/userinfo",
            }),
        )
        .with("idp.example.com/token", move |request: &client::Request| {
            if String::from_utf8_lossy(request.body()).contains("grant_type=refresh_token") {
                let (status, body) = answer.0.lock().unwrap().clone();
                return client::response().status(status).json(body);
            }
            let mut all = claims.0.lock().unwrap().clone();
            for (name, value) in [
                ("iss", json!(ISSUER)),
                ("aud", json!(CLIENT_ID)),
                ("exp", json!(laravel::now().timestamp().as_second() + 600)),
                ("nonce", json!(nonce.lock().unwrap().clone())),
            ] {
                all[name] = value;
            }
            let mut times = signed_in_times.lock().unwrap();
            *times += 1;
            let refresh_token = if *times == 1 {
                "refresh-1".to_owned()
            } else {
                format!("refresh-again-{times}")
            };
            client::response().json(json!({
                "access_token": "an-access-token",
                "refresh_token": refresh_token,
                "id_token": id_token(&all),
            }))
        })
}

fn still_let_in() -> RefreshAnswer {
    RefreshAnswer(Arc::new(Mutex::new((
        200,
        json!({ "access_token": "a-new-access-token", "refresh_token": "refresh-2" }),
    ))))
}

fn the_provider_was_asked(http: &HttpFake, with_token: &str) -> bool {
    http.sent().iter().any(|request| {
        let body = String::from_utf8_lossy(request.body());
        body.contains("grant_type=refresh_token") && body.contains(&format!("refresh_token={with_token}"))
    })
}

fn nobody_was_asked(http: &HttpFake) {
    http.assert_not_sent(|request| String::from_utf8_lossy(request.body()).contains("grant_type=refresh_token"));
}

/// One provider, and passwords too: a person can have a session of each kind.
fn app_with_the_provider_and_passwords() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            // A person is asked about every five minutes here, so that a test moves time a little and a session nobody uses does not lapse of itself.
            ("OIDC_SESSION_CHECK_MINUTES", "5"),
        ])
        .create()
}

fn app_that_never_checks() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_SESSION_CHECK_MINUTES", "0"),
        ])
        .create()
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn a_person_the_provider_no_longer_lets_in_loses_the_sessions_they_started_through_it_and_no_others(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordSignInUpdateService;
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let answer = still_let_in();
    let http = provider_that_can_be_asked_again(&claims, &nonce, &answer);
    let through_the_provider = sign_in_through(&app, "staff", &nonce, None).await;
    through_the_provider.assert_redirect_to("/app");
    app.get("/app/cars")
        .with_cookies_from(&through_the_provider)
        .await
        .assert_ok();
    // The same person, with a password of their own, has a session started that way too.
    let user_id: laravel::str::Uuid = laravel::db::table("users")
        .filter(laravel::db::col("email").eq("ada@example.com"))
        .pluck::<String>("id")
        .await?[0]
        .parse()
        .unwrap();
    PasswordSignInUpdateService::set(user_id, "correct horse battery")
        .await
        .unwrap();
    let by_password = sign_in(&app, "ada@example.com").await;
    app.get("/app/cars").with_cookies_from(&by_password).await.assert_ok();
    // The token was asked for at sign-in (`offline_access`) and is kept, encrypted: never in the clear.
    let kept: Vec<String> = laravel::db::table("oidc_refresh_tokens")
        .pluck("refresh_token_encrypted")
        .await?;
    assert_eq!(kept.len(), 1);
    assert!(!kept[0].contains("refresh-1"), "the token is kept in the clear");

    // Not yet due: the provider is not asked.
    let before = OidcSessionCheckService::run().await?;
    assert_eq!(before, Default::default());
    nobody_was_asked(&http);

    // Due, and the provider still lets the person in: the sessions stand, and the new token replaces the old.
    app.travel(6.minutes());
    let still = OidcSessionCheckService::run().await?;
    assert_eq!(
        (still.still_let_in_count, still.ended_count, still.unknown_count),
        (1, 0, 0)
    );
    assert!(the_provider_was_asked(&http, "refresh-1"));
    app.get("/app/cars")
        .with_cookies_from(&through_the_provider)
        .await
        .assert_ok();

    // Due again: the new token is the one that is sent. The provider cannot be reached or fails on its own account: nothing is decided, the session stands.
    app.travel(6.minutes());
    *answer.0.lock().unwrap() = (500, json!({ "error": "server_error" }));
    let unknown = OidcSessionCheckService::run().await?;
    assert_eq!(
        (unknown.still_let_in_count, unknown.ended_count, unknown.unknown_count),
        (0, 0, 1)
    );
    assert!(
        the_provider_was_asked(&http, "refresh-2"),
        "the token the provider rotated to is the one asked with"
    );
    app.get("/app/cars")
        .with_cookies_from(&through_the_provider)
        .await
        .assert_ok();
    // A person the provider gave no answer about is asked again after the interval, not at the next run.
    app.travel(6.minutes());
    *answer.0.lock().unwrap() = (400, json!({ "error": "invalid_client" }));
    assert_eq!(
        OidcSessionCheckService::run().await?.unknown_count,
        1,
        "a client set up wrong says nothing of the person"
    );
    // Nor does a provider that says this client may not use refresh tokens: that is its setup too, and nobody loses a session for it.
    app.travel(6.minutes());
    *answer.0.lock().unwrap() = (400, json!({ "error": "unauthorized_client" }));
    let unauthorized = OidcSessionCheckService::run().await?;
    assert_eq!((unauthorized.ended_count, unauthorized.unknown_count), (0, 1));
    app.get("/app/cars")
        .with_cookies_from(&through_the_provider)
        .await
        .assert_ok();
    app.get("/app/cars")
        .with_cookies_from(&through_the_provider)
        .await
        .assert_ok();

    // The provider refuses the token: the sessions through it end at once, the token is forgotten, and the activity says so by the person's id.
    // (The other session is used meanwhile, as a person does: a session nobody uses for a long time lapses of itself.)
    app.get("/app/cars").with_cookies_from(&by_password).await.assert_ok();
    app.travel(6.minutes());
    *answer.0.lock().unwrap() = (400, json!({ "error": "invalid_grant" }));
    let ended = OidcSessionCheckService::run().await?;
    assert_eq!(
        (ended.still_let_in_count, ended.ended_count, ended.unknown_count),
        (0, 1, 0)
    );
    app.get("/app/cars")
        .with_cookies_from(&through_the_provider)
        .await
        .assert_redirect_to("/auth/sign-in");
    app.get("/app/cars").with_cookies_from(&by_password).await.assert_ok();
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 0);
    let entries: Vec<String> = laravel::db::table("activity_entries").pluck("event_key").await?;
    assert!(entries.iter().any(|entry| entry == "oidc.session_ended"), "{entries:?}");

    // Run again: nothing is left to do.
    assert_eq!(OidcSessionCheckService::run().await?, Default::default());
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn the_scheduled_job_run_twice_leaves_the_same_state_as_run_once(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckJob;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let answer = still_let_in();
    let http = provider_that_can_be_asked_again(&claims, &nonce, &answer);
    let signed_in = sign_in_through(&app, "staff", &nonce, None).await;
    app.travel(31.minutes());
    *answer.0.lock().unwrap() = (400, json!({ "error": "invalid_grant" }));

    OidcSessionCheckJob::scheduled().dispatch().await?;
    let after_one = laravel::db::table("user_sessions")
        .filter(laravel::db::col("revoked_at").is_not_null())
        .count()
        .await?;
    OidcSessionCheckJob::scheduled().dispatch().await?;
    let after_two = laravel::db::table("user_sessions")
        .filter(laravel::db::col("revoked_at").is_not_null())
        .count()
        .await?;

    assert_eq!((after_one, after_two), (1, 1));
    let questions = http
        .sent()
        .iter()
        .filter(|request| String::from_utf8_lossy(request.body()).contains("grant_type=refresh_token"))
        .count();
    assert_eq!(questions, 1, "the second run found nobody due and asked nothing");
    app.get("/app/cars")
        .with_cookies_from(&signed_in)
        .await
        .assert_redirect_to("/auth/sign-in");
    Ok(())
}

#[laravel::test(app = app_that_never_checks)]
async fn with_the_check_turned_off_the_provider_is_never_asked(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    sign_in_through(&app, "staff", &nonce, None).await;
    app.travel(2.days());

    assert_eq!(OidcSessionCheckService::run().await?, Default::default());
    nobody_was_asked(&http);
    assert_eq!(
        laravel::db::table("oidc_refresh_tokens").count().await?,
        0,
        "a token nothing will use is not kept"
    );
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn a_token_of_a_person_with_no_session_through_the_provider_left_is_dropped_without_asking(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    let signed_in = sign_in_through(&app, "staff", &nonce, None).await;
    app.post("/app/sign-out").with_cookies_from(&signed_in).await;
    app.travel(31.minutes());

    let run = OidcSessionCheckService::run().await?;

    assert_eq!(run.forgotten_count, 1);
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 0);
    nobody_was_asked(&http);
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn forgetting_a_person_forgets_their_token(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSignInDeletionService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    sign_in_through(&app, "staff", &nonce, None).await;
    let user_id: laravel::str::Uuid = laravel::db::table("users").pluck::<String>("id").await?[0]
        .parse()
        .unwrap();
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 1);

    OidcSignInDeletionService::forget(user_id).await?;

    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 0);
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider)]
async fn removing_a_provider_removes_the_tokens_it_gave_and_no_others(app: Application) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    // The first person in is made an admin by the group, and adds a second provider, as an admin does.
    let admin = sign_in_through(&app, "staff", &nonce, None).await;
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form([
            ("key", "partners"),
            ("label", "Partners"),
            ("issuer", ISSUER),
            ("client_id", CLIENT_ID),
            ("client_secret", "a-partner-secret-value-kept-safe"),
            ("groups_claim", "groups"),
            ("admin_group", ""),
        ])
        .await
        .assert_redirect_to("/app/settings/sign-in/oidc/partners");
    sign_in_through(&app, "partners", &nonce, None).await;
    let providers: Vec<String> = laravel::db::table("oidc_refresh_tokens").pluck("provider").await?;
    assert_eq!(providers.len(), 2, "{providers:?}");

    app.request(laravel::http::Method::DELETE, "/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .await;

    let left: Vec<String> = laravel::db::table("oidc_refresh_tokens").pluck("provider").await?;
    assert_eq!(left, ["staff"]);
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn a_token_of_a_person_whose_sessions_have_all_lapsed_by_age_is_dropped_without_asking(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    sign_in_through(&app, "staff", &nonce, None).await;
    // Nobody revoked the session: it lapsed by its age (the project's `AUTH_SESSION_DAYS`).
    app.travel(60.days());

    let run = OidcSessionCheckService::run().await?;

    assert_eq!(run.forgotten_count, 1);
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 0);
    nobody_was_asked(&http);
    Ok(())
}

/// An admin (made so by the group of the first provider) adds a second provider, `partners`, that people sign in with too.
async fn add_the_partners_provider(app: &Application, admin: &laravel::testing::TestResponse) {
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(admin)
        .form([
            ("key", "partners"),
            ("label", "Partners"),
            ("issuer", ISSUER),
            ("client_id", CLIENT_ID),
            ("client_secret", "a-partner-secret-value-kept-safe"),
            ("groups_claim", "groups"),
            ("admin_group", ""),
        ])
        .await
        .assert_redirect_to("/app/settings/sign-in/oidc/partners");
}

#[laravel::test(app = app_with_only_the_provider)]
async fn a_provider_that_is_switched_off_is_not_asked_and_its_tokens_are_kept_for_when_it_is_on_again(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    let admin = sign_in_through(&app, "staff", &nonce, None).await;
    add_the_partners_provider(&app, &admin).await;
    sign_in_through(&app, "partners", &nonce, None).await;
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 2);
    // The admin switches the provider they added off.
    app.put("/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .form([
            ("label", "Partners"),
            ("issuer", ISSUER),
            ("client_id", CLIENT_ID),
            ("groups_claim", "groups"),
            ("admin_group", ""),
            ("active", "false"),
        ])
        .await;
    app.travel(31.minutes());

    let run = OidcSessionCheckService::run().await?;

    // Only the provider that is in use is asked; the switched-off one's token stays.
    assert_eq!((run.still_let_in_count, run.ended_count, run.unknown_count), (1, 0, 0));
    let asked = http
        .sent()
        .iter()
        .filter(|request| String::from_utf8_lossy(request.body()).contains("grant_type=refresh_token"))
        .count();
    assert_eq!(asked, 1);
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 2);
    Ok(())
}

#[laravel::test(app = app_with_only_the_provider)]
async fn changing_the_issuer_of_a_provider_forgets_the_tokens_the_old_issuer_gave(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    let admin = sign_in_through(&app, "staff", &nonce, None).await;
    add_the_partners_provider(&app, &admin).await;
    sign_in_through(&app, "partners", &nonce, None).await;
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 2);

    app.put("/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .form([
            ("label", "Partners"),
            ("issuer", "https://another-idp.example.com"),
            ("client_id", CLIENT_ID),
            ("client_secret", "a-new-secret-typed-again-for-the-new-issuer"),
            ("groups_claim", "groups"),
            ("admin_group", ""),
            ("active", "true"),
        ])
        .await;

    let left: Vec<String> = laravel::db::table("oidc_refresh_tokens").pluck("provider").await?;
    assert_eq!(left, ["staff"], "the old issuer's token is not sent to the new one");
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn signing_in_again_replaces_the_token_so_that_the_provider_is_asked_with_the_newest(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    sign_in_through(&app, "staff", &nonce, None).await;
    sign_in_through(&app, "staff", &nonce, None).await;
    assert_eq!(
        laravel::db::table("oidc_refresh_tokens").count().await?,
        1,
        "one token for one person at one provider, the later in place of the earlier"
    );
    app.travel(31.minutes());

    let run = OidcSessionCheckService::run().await?;

    assert_eq!(run.still_let_in_count, 1);
    assert!(
        the_provider_was_asked(&http, "refresh-again-2"),
        "the newest token is the one asked with"
    );
    assert!(
        !the_provider_was_asked(&http, "refresh-1"),
        "and not the one it replaced"
    );
    Ok(())
}

fn app_that_asks_about_one_person_at_a_time() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_SESSION_CHECK_PEOPLE_PER_RUN", "1"),
        ])
        .create()
}

#[laravel::test(app = app_that_asks_about_one_person_at_a_time)]
async fn a_run_asks_about_at_most_its_number_of_people_the_longest_ago_first_and_the_next_run_reaches_the_others_even_when_the_first_got_no_answer(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let answer = RefreshAnswer(Arc::new(Mutex::new((500, json!({ "error": "server_error" })))));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &answer);
    // Ada signs in first (her token is `refresh-1`), Grace after (`refresh-again-2`).
    sign_in_through(&app, "staff", &nonce, None).await;
    *claims.0.lock().unwrap() = json!({ "sub": "grace-1", "name": "Grace Hopper", "email": "grace@example.com", "email_verified": true, "groups": [] });
    sign_in_through(&app, "staff", &nonce, None).await;
    app.travel(31.minutes());

    // The provider gives no answer: one person is asked, the one who was asked longest ago, and counts as asked.
    let first = OidcSessionCheckService::run().await?;
    assert_eq!(
        (first.unknown_count, first.still_let_in_count, first.ended_count),
        (1, 0, 0)
    );
    assert!(the_provider_was_asked(&http, "refresh-1"));
    assert!(!the_provider_was_asked(&http, "refresh-again-2"));

    // The next run reaches the other, and does not ask the first again: the people behind one that never answers are not left unreached.
    let second = OidcSessionCheckService::run().await?;
    assert_eq!(second.unknown_count, 1);
    assert!(the_provider_was_asked(&http, "refresh-again-2"));
    let asked_ada = http
        .sent()
        .iter()
        .filter(|request| String::from_utf8_lossy(request.body()).contains("refresh_token=refresh-1"))
        .count();
    assert_eq!(asked_ada, 1, "not asked again before the interval has passed");
    Ok(())
}

fn app_with_an_admin_group_that_asks_about_one_person_at_a_time() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            ("AUTH_SIGN_UP", "open"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_STAFF_ADMIN_GROUP", "app-admins"),
            ("OIDC_SESSION_CHECK_PEOPLE_PER_RUN", "1"),
        ])
        .create()
}

#[laravel::test(app = app_with_an_admin_group_that_asks_about_one_person_at_a_time)]
async fn the_tokens_of_a_switched_off_provider_do_not_keep_the_next_people_from_being_reached(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckService;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    // Ada signs in (`refresh-1`), adds a second provider and signs in through it (`refresh-again-2`), and Grace signs in after (`refresh-again-3`).
    let admin = sign_in_through(&app, "staff", &nonce, None).await;
    add_the_partners_provider(&app, &admin).await;
    sign_in_through(&app, "partners", &nonce, None).await;
    *claims.0.lock().unwrap() = json!({ "sub": "grace-1", "name": "Grace Hopper", "email": "grace@example.com", "email_verified": true, "groups": [] });
    sign_in_through(&app, "staff", &nonce, None).await;
    app.put("/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .form([
            ("label", "Partners"),
            ("issuer", ISSUER),
            ("client_id", CLIENT_ID),
            ("groups_claim", "groups"),
            ("admin_group", ""),
            ("active", "false"),
        ])
        .await;
    app.travel(31.minutes());

    // One person a run: the switched-off provider's token counts as looked at, so the runs that follow reach Grace behind it.
    for _ in 0..3 {
        OidcSessionCheckService::run().await?;
    }

    assert!(the_provider_was_asked(&http, "refresh-again-3"), "Grace is reached");
    assert!(
        !the_provider_was_asked(&http, "refresh-again-2"),
        "the switched-off provider is never asked"
    );
    Ok(())
}

const LINK: &str = "/app/settings/security/oidc/staff/link";

/// A signed-in person presses "Connect": the answer sends them to the provider, and the provider sends them back with a code.
async fn connect_through_the_provider(
    app: &Application,
    session: &laravel::testing::TestResponse,
    nonce: &Arc<Mutex<String>>,
) -> laravel::testing::TestResponse {
    let out = app.post(LINK).with_cookies_from(session).await;
    let location = out
        .header("x-inertia-location")
        .or_else(|| out.header("location"))
        .expect("sent to the provider")
        .to_owned();
    assert!(location.starts_with("https://idp.example.com/authorize?"), "{location}");
    *nonce.lock().unwrap() = query_of(&location, "nonce");
    let state = query_of(&location, "state");
    app.get(format!("/auth/sign-in/oidc/staff/callback?code=the-code&state={state}"))
        .with_cookies_from(&out)
        .await
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn a_signed_in_person_connects_the_provider_to_their_own_account_and_it_is_never_matched_by_an_address(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    // An account made with a password, with the address the provider vouches for: signing in at the provider does not take it over by the address.
    user_with_password("ada@example.com", false).await;
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/auth/sign-in");
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 0);

    // Signed in, the person connects it: they go to the provider and come back to their settings, with the provider's id linked to them.
    let signed_in = sign_in(&app, "ada@example.com").await;
    let back = connect_through_the_provider(&app, &signed_in, &nonce).await;
    back.assert_redirect_to("/app/settings/security/factors");
    back.assert_session_has(
        "status",
        "Your account at Staff is connected to this account. You can sign in with it.",
    );
    let linked: Vec<String> = laravel::db::table("oidc_sign_ins").pluck("subject").await?;
    assert_eq!(linked, ["idp-user-1"]);
    // Nothing was signed in by it: the session that did it is the one they had.
    app.get("/app/cars").with_cookies_from(&back).await.assert_ok();

    // Now signing in at the provider is this account.
    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn connecting_needs_a_post_a_signed_in_person_and_a_recent_proof_and_does_not_move_an_account_that_is_another_users(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    user_with_password("ada@example.com", false).await;
    user_with_password("bob@example.com", false).await;
    let ada_session = sign_in(&app, "ada@example.com").await;

    // A link someone is led to follow does not start it (it is a form with the page's token), and a visitor who is not signed in is sent to sign in.
    app.get(LINK).with_cookies_from(&ada_session).await.assert_status(405);
    app.post(LINK).await.assert_redirect_to("/auth/sign-in");

    // Bob connects the provider's account first.
    let bob_session = sign_in(&app, "bob@example.com").await;
    connect_through_the_provider(&app, &bob_session, &nonce)
        .await
        .assert_redirect_to("/app/settings/security/factors");
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 1);

    // The same account at the provider cannot be taken by ada: it stays bob's, and ada is told.
    let refused = connect_through_the_provider(&app, &ada_session, &nonce).await;
    refused.assert_redirect_to("/app/settings/security/factors");
    refused.assert_session_has(
        "problem",
        "That account at Staff is connected to another user here. Sign in as that user to move it.",
    );
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 1);

    // Long after signing in, connecting asks the person to verify it is them first, and does not even go to the provider.
    app.travel(1.hours());
    let stale = app.post(LINK).with_cookies_from(&ada_session).await;
    stale.assert_redirect_to("/app/settings/security/factors");
    stale.assert_session_has("problem", "Verify it's you first.");
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn the_security_page_lists_each_provider_with_whether_it_is_connected(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    user_with_password("ada@example.com", false).await;
    let signed_in = sign_in(&app, "ada@example.com").await;
    app.get("/app/settings/security")
        .with_cookies_from(&signed_in)
        .await
        .assert_inertia()
        .satisfies::<serde_json::Value>("sign_in_methods", |methods| {
            let oidc = methods
                .as_array()
                .unwrap()
                .iter()
                .find(|method| method["key"] == "oidc")
                .unwrap();
            oidc["links"][0]["key"] == "staff"
                && oidc["links"][0]["linked"] == false
                && oidc["links"][0]["path"] == LINK
        });
    connect_through_the_provider(&app, &signed_in, &nonce).await;
    app.get("/app/settings/security")
        .with_cookies_from(&signed_in)
        .await
        .assert_inertia()
        .satisfies::<serde_json::Value>("sign_in_methods", |methods| {
            let oidc = methods
                .as_array()
                .unwrap()
                .iter()
                .find(|method| method["key"] == "oidc")
                .unwrap();
            oidc["links"][0]["linked"] == true
        });
    Ok(())
}

/// Presses "Connect" and goes to the provider: the response carrying the session that remembers it, and the state the provider will send back.
async fn press_connect(
    app: &Application,
    session: &laravel::testing::TestResponse,
    nonce: &Arc<Mutex<String>>,
) -> (laravel::testing::TestResponse, String) {
    let out = app.post(LINK).with_cookies_from(session).await;
    let location = out
        .header("x-inertia-location")
        .or_else(|| out.header("location"))
        .expect("sent to the provider")
        .to_owned();
    *nonce.lock().unwrap() = query_of(&location, "nonce");
    (out, query_of(&location, "state"))
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn connecting_started_by_one_user_is_not_finished_for_another_and_not_after_the_proof_went_stale(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    user_with_password("ada@example.com", false).await;
    user_with_password("bob@example.com", false).await;

    // Ada presses Connect; before the provider sends her back, another person signs in in the same browser and the way back arrives: it is not Ada's to finish.
    let ada_session = sign_in(&app, "ada@example.com").await;
    let (started, state) = press_connect(&app, &ada_session, &nonce).await;
    let bob = app
        .post("/auth/sign-in/password")
        .with_cookies_from(&started)
        .form([("email", "bob@example.com"), ("password", "correct horse battery")])
        .await;
    let back = app
        .get(format!("/auth/sign-in/oidc/staff/callback?code=the-code&state={state}"))
        .with_cookies_from(&bob)
        .await;
    back.assert_redirect_to("/app/settings/security/factors");
    back.assert_session_has(
        "problem",
        "Connecting was started by someone else in this browser. Start again from your settings.",
    );
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 0);

    // Ada's own proof goes stale between pressing Connect and coming back: it is asked again, and nothing is connected.
    let fresh = sign_in(&app, "ada@example.com").await;
    let (started, state) = press_connect(&app, &fresh, &nonce).await;
    app.travel(1.hours());
    let late = app
        .get(format!("/auth/sign-in/oidc/staff/callback?code=the-code&state={state}"))
        .with_cookies_from(&started)
        .await;
    late.assert_redirect_to("/app/settings/security/factors");
    late.assert_session_has("problem", "Verify it's you first, then connect the account again.");
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 0);
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn connecting_keeps_the_refresh_token_so_that_the_provider_can_be_asked_about_the_person_later(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    user_with_password("ada@example.com", false).await;
    let signed_in = sign_in(&app, "ada@example.com").await;

    connect_through_the_provider(&app, &signed_in, &nonce)
        .await
        .assert_redirect_to("/app/settings/security/factors");

    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 1);
    assert_eq!(laravel::db::table("oidc_refresh_tokens").count().await?, 1);
    Ok(())
}

fn app_whose_provider_cannot_be_reached() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", "https://down.example.com"),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
        ])
        .create()
}

#[laravel::test(app = app_whose_provider_cannot_be_reached)]
async fn connecting_a_provider_that_cannot_be_reached_says_so_on_the_page_the_person_pressed_it_on(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let _http = client::fake().with("down.example.com/*", client::failed_connection());
    user_with_password("ada@example.com", false).await;
    let signed_in = sign_in(&app, "ada@example.com").await;

    let refused = app.post(LINK).with_cookies_from(&signed_in).await;

    refused.assert_redirect_to("/app/settings/security/factors");
    refused.assert_session_has(
        "problem",
        "Staff cannot be reached right now. Try again, or use another way.",
    );
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 0);
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn connecting_whose_session_ended_before_the_provider_sent_the_person_back_connects_nothing(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    user_with_password("ada@example.com", false).await;
    let signed_in = sign_in(&app, "ada@example.com").await;
    let (started, state) = press_connect(&app, &signed_in, &nonce).await;
    // The session that pressed Connect is ended (signed out elsewhere) while the person is at the provider: nobody is signed in when the way back arrives.
    let session_id: String = laravel::db::table("user_sessions").pluck("id").await?.remove(0);
    app.post(format!("/app/settings/security/sessions/{session_id}/revoke"))
        .with_cookies_from(&started)
        .await;

    let back = app
        .get(format!("/auth/sign-in/oidc/staff/callback?code=the-code&state={state}"))
        .with_cookies_from(&started)
        .await;

    back.assert_redirect_to("/app/settings/security/factors");
    back.assert_session_has(
        "problem",
        "Connecting was started by someone else in this browser. Start again from your settings.",
    );
    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 0);
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn signing_in_through_the_provider_as_someone_else_is_not_done_as_whoever_is_signed_in_in_that_browser(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(
        json!({ "sub": "grace-1", "name": "Grace Hopper", "email": "grace@example.com", "email_verified": true, "groups": [] }),
    )));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    let ada_id = user_with_password("ada@example.com", false).await;
    // Ada is signed in in this browser; a person signs in at the provider, as Grace, in the same browser.
    let ada_session = sign_in(&app, "ada@example.com").await;
    let out = app
        .get("/auth/sign-in/oidc/staff")
        .with_cookies_from(&ada_session)
        .await;
    let location = out.header("location").expect("sent to the provider").to_owned();
    *nonce.lock().unwrap() = query_of(&location, "nonce");
    let state = query_of(&location, "state");
    let back = app
        .get(format!("/auth/sign-in/oidc/staff/callback?code=the-code&state={state}"))
        .with_cookies_from(&out)
        .await;
    back.assert_redirect_to("/app");

    // Grace's account was made, and the entry about it does not name Ada as who did it.
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("email").eq("grace@example.com"))
            .count()
            .await?,
        1
    );
    let principals: Vec<Option<String>> = laravel::db::table("activity_entries")
        .filter(laravel::db::col("event_key").eq("oidc.person_linked"))
        .pluck("principal_id")
        .await?;
    assert!(!principals.is_empty());
    assert!(
        principals
            .iter()
            .all(|principal| principal.as_deref() != Some(ada_id.to_string().as_str())),
        "{principals:?}"
    );
    Ok(())
}

fn app_with_passwords_and_the_check_turned_off() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_SESSION_CHECK_MINUTES", "0"),
        ])
        .create()
}

#[laravel::test(app = app_with_passwords_and_the_check_turned_off)]
async fn connecting_with_the_check_turned_off_connects_and_keeps_no_token(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider_that_can_be_asked_again(&claims, &nonce, &still_let_in());
    user_with_password("ada@example.com", false).await;
    let signed_in = sign_in(&app, "ada@example.com").await;

    connect_through_the_provider(&app, &signed_in, &nonce)
        .await
        .assert_redirect_to("/app/settings/security/factors");

    assert_eq!(laravel::db::table("oidc_sign_ins").count().await?, 1);
    assert_eq!(
        laravel::db::table("oidc_refresh_tokens").count().await?,
        0,
        "a token nothing will use is not kept"
    );
    Ok(())
}

fn app_that_names_oidc_in_the_methods_and_goes_straight() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            // OpenID Connect is on by its own rule and is named here too: it is one way in, not two.
            ("AUTH_METHODS", "oidc"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_GO_STRAIGHT", "true"),
        ])
        .create()
}

#[laravel::test(app = app_that_names_oidc_in_the_methods_and_goes_straight)]
async fn naming_oidc_in_the_methods_counts_it_once_so_the_sign_in_page_still_goes_straight(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_redirect_to("/auth/sign-in/oidc/staff");
    Ok(())
}

fn app_with_a_provider_that_is_trusted_for_addresses(trust: &'static str) -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "none"),
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", ISSUER),
            ("OIDC_STAFF_CLIENT_ID", CLIENT_ID),
            ("OIDC_STAFF_CLIENT_SECRET", "test-client-secret"),
            ("OIDC_STAFF_TRUST_EMAIL", trust),
        ])
        .create()
}

fn app_that_does_not_trust_the_providers_addresses() -> Application {
    app_with_a_provider_that_is_trusted_for_addresses("false")
}

fn app_that_trusts_the_providers_addresses() -> Application {
    app_with_a_provider_that_is_trusted_for_addresses("true")
}

fn an_unverified_ada() -> serde_json::Value {
    json!({ "sub": "idp-user-1", "name": "Ada Lovelace", "email": "ada@example.com", "email_verified": false, "groups": [] })
}

#[laravel::test(app = app_that_does_not_trust_the_providers_addresses)]
async fn a_provider_that_does_not_vouch_for_the_address_makes_no_account_and_says_why_to_the_person_and_to_the_administrator(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(an_unverified_ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);

    let refused = sign_in_through(&app, "staff", &nonce, None).await;

    refused.assert_redirect_to("/auth/sign-in");
    refused.assert_session_has(
        "status",
        "The sign-in did not vouch for your email address, so no account could be made or linked. Ask whoever runs this service to set the sign-in up to vouch for addresses.",
    );
    assert_eq!(laravel::db::table("users").count().await?, 0);
    // The administrator finds why in the provider's activity (the entry holds the provider and no address).
    let entries: Vec<String> = laravel::db::table("activity_entries").pluck("event_key").await?;
    assert!(
        entries.iter().any(|entry| entry == "oidc.email_not_vouched"),
        "{entries:?}"
    );
    Ok(())
}

#[laravel::test(app = app_that_trusts_the_providers_addresses)]
async fn a_provider_the_deployment_trusts_for_addresses_makes_the_account_although_its_claim_says_false(
    app: Application,
) -> laravel::Result<()> {
    let claims = Claims(Arc::new(Mutex::new(an_unverified_ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);

    sign_in_through(&app, "staff", &nonce, None)
        .await
        .assert_redirect_to("/app");

    assert_eq!(laravel::db::table("users").count().await?, 1);
    Ok(())
}

#[laravel::test(app = app_with_the_provider_and_passwords)]
async fn a_refused_sign_in_in_a_browser_where_someone_else_is_signed_in_does_not_name_them_as_who_did_it(
    app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::testing::sign_in;

    let claims = Claims(Arc::new(Mutex::new(an_unverified_ada())));
    let nonce = Arc::new(Mutex::new(String::new()));
    let _http = provider(&claims, &nonce);
    let grace_id = user_with_password("grace@example.com", false).await;
    let grace_session = sign_in(&app, "grace@example.com").await;
    let out = app
        .get("/auth/sign-in/oidc/staff")
        .with_cookies_from(&grace_session)
        .await;
    let location = out.header("location").expect("sent to the provider").to_owned();
    assert!(location.starts_with("https://idp.example.com/authorize?"), "{location}");
    *nonce.lock().unwrap() = query_of(&location, "nonce");
    let state = query_of(&location, "state");
    let back = app
        .get(format!("/auth/sign-in/oidc/staff/callback?code=the-code&state={state}"))
        .with_cookies_from(&out)
        .await;
    back.assert_redirect_to("/auth/sign-in");

    let principals: Vec<Option<String>> = laravel::db::table("activity_entries")
        .filter(laravel::db::col("event_key").eq("oidc.email_not_vouched"))
        .pluck("principal_id")
        .await?;
    assert!(!principals.is_empty(), "the refusal is recorded");
    assert!(
        principals
            .iter()
            .all(|principal| principal.as_deref() != Some(grace_id.to_string().as_str())),
        "{principals:?}"
    );
    Ok(())
}

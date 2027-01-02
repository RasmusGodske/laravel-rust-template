mod request_id;
mod trusted_proxies;

use app::modules::car::{CarCreationOnBehalfService, CarInput};
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;

fn production_app() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("APP_URL", "https://example.test"), ("SESSION_SECURE_COOKIE", "true")])
        .create()
}

/// The `Set-Cookie` of the session, which is the one that ends in `_session`.
fn session_cookie(response: &TestResponse) -> String {
    response
        .headers()
        .get_all("set-cookie")
        .iter()
        .filter_map(|value| value.to_str().ok())
        .find(|cookie| cookie.contains("_session="))
        .unwrap_or_else(|| panic!("no session cookie was set"))
        .to_owned()
}

fn assert_headers(response: &TestResponse, production: bool) {
    response
        .assert_header_present("content-security-policy")
        .assert_header("referrer-policy", "strict-origin-when-cross-origin")
        .assert_header("x-content-type-options", "nosniff")
        .assert_header_present("x-frame-options")
        .assert_header_present("permissions-policy");
    let csp = response
        .header("content-security-policy")
        .unwrap_or_default()
        .to_owned();
    assert!(
        csp.contains("frame-ancestors 'none'"),
        "no framing by other sites: {csp}"
    );
    if production {
        response.assert_header_contains("strict-transport-security", "max-age=");
    }
}

#[laravel::test(app = production_app)]
async fn every_space_sends_the_security_headers_and_sessions_are_locked_down(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    user_with_password("root@example.com", true).await;

    // Public space.
    let public = app.get("/auth/sign-in").await;
    assert_headers(&public, true);
    let cookie = session_cookie(&public);
    assert!(cookie.contains("HttpOnly"), "session cookie flags: {cookie}");
    assert!(cookie.contains("SameSite=Lax"), "session cookie flags: {cookie}");
    assert!(cookie.contains("Secure"), "session cookie flags: {cookie}");

    // The session id changes at sign-in.
    let signed_in = sign_in(&app, "ada@example.com").await;
    assert_ne!(
        cookie,
        session_cookie(&signed_in),
        "the session cookie did not change at sign-in"
    );

    // App and admin spaces, and an error page.
    assert_headers(&app.get("/app/cars").with_cookies_from(&signed_in).await, true);
    let admin = sign_in(&app, "root@example.com").await;
    assert_headers(&app.get("/app/settings/users").with_cookies_from(&admin).await, true);
    assert_headers(&app.get("/no-such-page").await, true);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn ids_in_urls_are_random_never_sequential(app: Application) -> laravel::Result<()> {
    let actor = Actor::user(laravel::str::uuid());
    let input: CarInput = serde_json::from_value(serde_json::json!({ "name": "A", "make": "B", "model_year": 2000 }))?;
    let car = CarCreationOnBehalfService::new(&actor).create(input).await.unwrap();
    assert!(car.id.parse::<laravel::str::Uuid>().is_ok(), "{} is not a UUID", car.id);
    assert!(
        !car.id.chars().all(|c| c.is_ascii_digit()),
        "a sequential id: {}",
        car.id
    );

    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    // A guessable id in the URL is not found.
    app.get("/app/cars/42")
        .with_cookies_from(&session)
        .await
        .assert_not_found();
    Ok(())
}

/// The framework refuses a body over 2 MB before any handler runs. A route that receives a file raises that with `LimitBody` (`docs/paths.md`, rule 11); a service
/// that allows more than 2 MB on a route that did not is wrong, and only this fact, or a test that sends the service's limit plus one byte and asserts the
/// service's own answer, shows it.
#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_body_over_two_megabytes_is_refused_before_the_handler_on_a_route_that_did_not_raise_the_limit(
    app: Application,
) -> laravel::Result<()> {
    let under = app.post("/auth/sign-in/password").body(vec![b'a'; 1024 * 1024]).await;
    assert_ne!(under.status(), 413, "a body of 1 MB is the handler's to judge");
    let over = app
        .post("/auth/sign-in/password")
        .body(vec![b'a'; 2 * 1024 * 1024 + 1])
        .await;
    assert_eq!(over.status(), 413, "{}", over.text());
    Ok(())
}

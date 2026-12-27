//! OpenID Connect in the sign-in overview: it is listed with its own page, not ticked, and on when a provider is active.

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn openid_connect_is_on_when_a_provider_is_active_and_with_no_method_ticked_somebody_must_be_able_to_sign_in(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    let methods = |value: &str| vec![("methods".to_owned(), value.to_owned())];

    // OpenID Connect is not a method to tick: it is listed, but not ticked, and off while no provider is active.
    let page = app.get("/app/settings/sign-in").with_cookies_from(&admin).await;
    page.assert_inertia()
        .equals(&format!("methods.{}.key", oidc_position()), "oidc")
        .equals(&format!("methods.{}.ticked", oidc_position()), false)
        .equals(&format!("methods.{}.on", oidc_position()), false)
        .equals("methods.0.ticked", true);
    // Naming it in the setting is a mistake.
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form(methods("password,oidc"))
        .await
        .assert_redirect();
    // With nothing ticked and no active provider nobody could sign in: refused, nothing saved.
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form(methods("none"))
        .await
        .assert_redirect();
    let saved: Vec<String> = laravel::db::table("app_settings").pluck("name").await?;
    assert!(saved.is_empty(), "something was saved: {saved:?}");

    // A provider that is active makes OpenID Connect on, and then no ticked method is allowed: `none` is saved.
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form([
            ("key", "staff"),
            ("label", "Staff"),
            ("issuer", "https://login.example.com"),
            ("client_id", "app"),
            ("client_secret", "a-secret-that-is-long-enough"),
        ])
        .await
        .assert_redirect();
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form(methods("none"))
        .await
        .assert_redirect();
    let page = app.get("/app/settings/sign-in").with_cookies_from(&admin).await;
    page.assert_inertia()
        .equals("settings.0.value", "none")
        .equals(&format!("methods.{}.on", oidc_position()), true);
    // The sign-in page then has the provider's button and no password form.
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("ways.0.data.buttons.0.href", "/auth/sign-in/oidc/staff");

    // The provider is now the only way in: it cannot be switched off or removed, and the page says why.
    let off = || {
        vec![
            ("label", "Staff"),
            ("issuer", "https://login.example.com"),
            ("client_id", "app"),
            ("active", "false"),
        ]
    };
    app.put("/app/settings/sign-in/oidc/staff")
        .with_cookies_from(&admin)
        .form(off())
        .await
        .assert_redirect();
    app.request(laravel::http::Method::DELETE, "/app/settings/sign-in/oidc/staff")
        .with_cookies_from(&admin)
        .await
        .assert_redirect();
    assert_eq!(laravel::db::table("oidc_providers").count().await?, 1);
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals(&format!("methods.{}.on", oidc_position()), true);

    // With a method ticked again, it may be switched off: it keeps its row, has no button, and OpenID Connect is off.
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form(methods("password"))
        .await
        .assert_redirect();
    app.put("/app/settings/sign-in/oidc/staff")
        .with_cookies_from(&admin)
        .form(off())
        .await
        .assert_redirect();
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals(&format!("methods.{}.on", oidc_position()), false);
    app.get("/auth/sign-in").await.assert_inertia().has_count("ways", 1);
    assert_eq!(laravel::db::table("oidc_providers").count().await?, 1);
    Ok(())
}

fn app_with_the_provider_in_the_environment() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password")])
        .create()
}

#[laravel::test(app = app_with_the_provider_in_the_environment)]
async fn it_says_where_its_own_page_is(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .satisfies::<Vec<serde_json::Value>>("methods", |methods| {
            methods
                .iter()
                .any(|method| method["key"] == "oidc" && method["page"]["href"] == "/app/settings/sign-in/oidc")
        });
    Ok(())
}

/// Where OpenID Connect stands in the list of methods the overview gets.
fn oidc_position() -> usize {
    use app::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;
    SignInRegistryQueryService::all()
        .iter()
        .position(|registration| registration.key == "oidc")
        .expect("OpenID Connect is registered")
}

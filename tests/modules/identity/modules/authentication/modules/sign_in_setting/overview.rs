use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

fn app_with_the_methods_set_by_the_deployment() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,oidc")])
        .create()
}

#[laravel::test(app = app_with_the_methods_set_by_the_deployment)]
async fn what_the_deployment_sets_wins_over_what_an_admin_saves_and_the_default_is_what_nobody_said(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form([("methods", "magic_link"), ("sign_up", "both")])
        .await
        .assert_redirect();

    let page = app.get("/app/settings/sign-in").with_cookies_from(&admin).await;
    page.assert_inertia()
        .component("identity/authentication/sign_in_setting/Show")
        .equals("settings.0.key", "methods")
        .equals("settings.0.source", "deployment")
        .equals("settings.0.value", "password,oidc")
        .equals("settings.0.environment_name", "AUTH_METHODS")
        .equals("settings.1.key", "sign_up")
        .equals("settings.1.source", "saved")
        .equals("settings.1.value", "both");
    // Each method registers itself; the one with a page of its own (the OpenID Connect providers) says where it is.
    page.assert_inertia()
        .has_count("methods", 4)
        .equals("methods.3.key", "oidc")
        .equals("methods.3.page.href", "/app/settings/sign-in/oidc")
        .equals("methods.0.key", "password")
        .equals("methods.0.page", serde_json::Value::Null);
    let saved: Vec<String> = laravel::db::table("app_settings").pluck("name").await?;
    assert_eq!(saved, ["sign_in.sign_up"]);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_saves_the_methods_a_bad_value_saves_nothing_and_a_normal_user_is_refused(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form([("methods", "password,passkey"), ("sign_up", "open")])
        .await
        .assert_redirect();
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("settings.0.source", "saved")
        .equals("settings.0.value", "password,passkey");

    // Each rule has a value that breaks it: none is saved.
    for (name, bad) in [
        ("methods", "carrier_pigeon"),
        ("methods", ","),
        ("sign_up", "everybody"),
        ("sign_up", ""),
    ] {
        app.put("/app/settings/sign-in")
            .with_cookies_from(&admin)
            .form([(name, bad)])
            .await
            .assert_redirect();
        let saved: Vec<String> = laravel::db::table("app_settings")
            .filter(laravel::db::col("name").eq(format!("sign_in.{name}")))
            .pluck("value")
            .await?;
        assert!(!saved.contains(&bad.to_owned()), "{name} = {bad:?} was saved");
    }
    let sign_up: Vec<String> = laravel::db::table("app_settings")
        .filter(laravel::db::col("name").eq("sign_in.sign_up"))
        .pluck("value")
        .await?;
    assert_eq!(sign_up, ["open"]);

    app.get("/app/settings/sign-in")
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.put("/app/settings/sign-in")
        .with_cookies_from(&normal)
        .form([("methods", "password")])
        .await
        .assert_forbidden();
    Ok(())
}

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
        .equals("methods.3.key", "oidc")
        .equals("methods.3.ticked", false)
        .equals("methods.3.on", false)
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
        .equals("methods.3.on", true);
    // The sign-in page then has the provider's button and no password form.
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("method_buttons.0.href", "/auth/sign-in/oidc/staff");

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
        .equals("methods.3.on", true);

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
        .equals("methods.3.on", false);
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .has_count("method_buttons", 0);
    assert_eq!(laravel::db::table("oidc_providers").count().await?, 1);
    Ok(())
}

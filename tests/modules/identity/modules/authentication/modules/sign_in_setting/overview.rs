use app::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch,
};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

/// The keys a person can tick, in order: the test saves two of them and names no method.
fn ticked() -> Vec<&'static str> {
    SignInRegistryQueryService::all()
        .into_iter()
        .filter(|registration| matches!(registration.switch, SignInRegistrySwitch::Ticked))
        .map(|registration| registration.key)
        .collect()
}

fn app_with_the_methods_set_by_the_deployment() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", ticked()[0])])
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
        .form([("methods", ticked()[1]), ("sign_up", "both")])
        .await
        .assert_redirect();

    let page = app.get("/app/settings/sign-in").with_cookies_from(&admin).await;
    page.assert_inertia()
        .component("identity/authentication/sign_in_setting/Show")
        .equals("settings.0.key", "methods")
        .equals("settings.0.source", "deployment")
        .equals("settings.0.value", ticked()[0])
        .equals("settings.0.environment_name", "AUTH_METHODS")
        .equals("settings.1.key", "sign_up")
        .equals("settings.1.source", "saved")
        .equals("settings.1.value", "both");
    // Each method registers itself: the page lists every one, in order.
    page.assert_inertia()
        .has_count("methods", SignInRegistryQueryService::all().len())
        .equals("methods.0.key", SignInRegistryQueryService::all()[0].key);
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
        .form([
            ("methods", format!("{},{}", ticked()[0], ticked()[1]).as_str()),
            ("sign_up", "open"),
        ])
        .await
        .assert_redirect();
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("settings.0.source", "saved")
        .equals("settings.0.value", format!("{},{}", ticked()[0], ticked()[1]));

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
        .form([("methods", ticked()[0])])
        .await
        .assert_forbidden();
    Ok(())
}

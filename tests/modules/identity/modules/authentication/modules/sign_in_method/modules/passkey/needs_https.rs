//! A passkey works only on a secure address: elsewhere it is on, but not shown, and the settings say why.

use laravel::testing::prelude::*;

fn app_on_a_plain_http_address() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("APP_URL", "http://app.example.com")])
        .create()
}

fn app_on_a_secure_address() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("APP_URL", "https://app.example.com")])
        .create()
}

fn has_a_way(keys: &[serde_json::Value], key: &str) -> bool {
    keys.iter().any(|way| way["key"] == key)
}

#[laravel::test(app = app_on_a_plain_http_address)]
async fn on_a_plain_http_address_the_passkey_is_not_shown(app: Application) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .satisfies::<Vec<serde_json::Value>>("ways", |ways| !has_a_way(&ways, "passkey"));
    Ok(())
}

#[laravel::test(app = app_on_a_secure_address)]
async fn on_a_secure_address_the_passkey_is_shown(app: Application) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .satisfies::<Vec<serde_json::Value>>("ways", |ways| has_a_way(&ways, "passkey"));
    Ok(())
}

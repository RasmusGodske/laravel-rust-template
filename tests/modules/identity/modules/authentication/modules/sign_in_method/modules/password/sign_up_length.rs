//! What the sign-up page says a password must be is what the server accepts.

use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

fn app_where_sign_up_is_open() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_SIGN_UP", "open")])
        .create()
}

#[laravel::test(app = app_where_sign_up_is_open)]
async fn the_length_the_page_names_is_the_shortest_password_the_server_accepts(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let page = app.get("/auth/sign-up").await;
    let mut length = 0;
    page.assert_inertia()
        .satisfies::<Vec<serde_json::Value>>("ways", |ways| {
            length = ways
                .iter()
                .find_map(|way| way["data"]["min_length"].as_u64())
                .unwrap_or_default() as usize;
            length > 0
        });
    let sign_up = |email: &str, password: String| {
        let app = &app;
        let form = [
            ("name", "Ada".to_owned()),
            ("email", email.to_owned()),
            ("password", password),
        ];
        async move { app.post("/auth/sign-up").form(form).await }
    };
    sign_up("short@example.com", "x".repeat(length - 1))
        .await
        .assert_redirect();
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("email").eq("short@example.com"))
            .count()
            .await?,
        0
    );
    sign_up("exact@example.com", "x".repeat(length)).await.assert_redirect();
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("email").eq("exact@example.com"))
            .count()
            .await?,
        1
    );
    Ok(())
}

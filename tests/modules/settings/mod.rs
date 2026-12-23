//! The settings page: cards that the modules hand over, for administrators only.

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_sees_the_cards_the_modules_handed_over_in_order_and_a_normal_user_is_refused(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.get("/app/settings")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("settings/Index")
        .has_count("cards", 2)
        .scope("cards.0", |card| {
            card.equals("key", "users")
                .equals("href", "/app/settings/users")
                .equals("icon", "Users")
                .etc()
        })
        .scope("cards.1", |card| {
            card.equals("key", "service-accounts")
                .equals("href", "/app/settings/service-accounts")
                .etc()
        });
    app.get("/app/settings")
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.get("/app/settings").await.assert_redirect();
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_settings_entry_is_in_the_navigation_of_an_admin_only(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.get("/app/projects")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .has_count("shell.navigation", 3)
        .equals("shell.navigation.2.href", "/app/settings");
    app.get("/app/projects")
        .with_cookies_from(&normal)
        .await
        .assert_inertia()
        .has_count("shell.navigation", 2);
    Ok(())
}

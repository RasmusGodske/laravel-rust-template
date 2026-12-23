use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_page_has_the_admin_shell_with_its_own_navigation(app: Application) {
    user_with_password("root@example.com", true).await;
    let session = sign_in(&app, "root@example.com").await;
    app.get("/adm/users")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .equals("shell.kind", "admin")
        .has_count("shell.navigation", 2)
        .equals("shell.navigation.0.href", "/adm/users")
        .equals("shell.navigation.1.href", "/adm/service-accounts");
    // The administration is reached from Settings, an entry of the app's navigation for an admin.
    app.get("/app/cars")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .equals("shell.signed_in_as.shows_admin", true)
        .has_count("shell.navigation", 2);
}

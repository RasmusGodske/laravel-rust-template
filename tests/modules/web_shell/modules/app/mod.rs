use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_app_page_has_the_app_shell_with_the_person_and_the_cars_entry(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    app.get("/app/cars")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .equals("shell.kind", "app")
        .equals("shell.signed_in_as.email", "ada@example.com")
        .equals("shell.signed_in_as.shows_admin", false)
        .has_count("shell.navigation", 1)
        .equals("shell.navigation.0.label", "Cars")
        .equals("shell.navigation.0.href", "/app/cars");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_front_door_of_the_app_leads_to_the_cars_and_a_guest_to_sign_in(app: Application) {
    app.get("/app").await.assert_redirect_to("/auth/sign-in");
    app.get("/").await.assert_redirect_to("/app");
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    app.get("/app")
        .with_cookies_from(&session)
        .await
        .assert_redirect_to("/app/cars");
}

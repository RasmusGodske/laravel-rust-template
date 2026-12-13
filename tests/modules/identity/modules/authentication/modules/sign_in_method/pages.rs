use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_guest_pages_render(app: Application) {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn");
    app.get("/auth/reset-password/abc")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/password/ResetPassword");
    app.get("/auth/sign-in/magic-link/abc")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/magic_link/MagicLink");
    app.get("/health").await.assert_ok();
}

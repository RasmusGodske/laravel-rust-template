use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_public_page_has_the_public_shell_and_no_person(app: Application) {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn")
        .equals("shell.kind", "public")
        .has("shell.app_name")
        .missing("shell.signed_in_as");
}

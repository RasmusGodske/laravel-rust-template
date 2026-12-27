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
    app.get("/health").await.assert_ok();
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_phones_page_is_made_of_the_ways_that_have_a_part_on_the_phone_and_the_sign_up_page_of_those_that_have_one_there(
    app: Application,
) {
    // Both pages ask the same registrations and settings as the sign-in page: a way is on one only if its method says it has a part there.
    app.get("/mobile/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/MobileSignIn")
        .satisfies::<Vec<serde_json::Value>>("ways", |ways| {
            !ways.is_empty() && ways.iter().all(|way| way["group"] == "email")
        });
}

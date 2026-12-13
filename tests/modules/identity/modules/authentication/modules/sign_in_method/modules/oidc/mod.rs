use app::modules::identity::modules::testing::user_with_password;
use laravel::auth::social::{self, Provider};
use laravel::testing::prelude::*;

fn app_with_oidc() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("AUTH_METHODS", "password,magic_link,oidc"),
            ("GOOGLE_CLIENT_ID", "id"),
            ("GOOGLE_CLIENT_SECRET", "secret"),
        ])
        .create()
}

#[laravel::test(app = app_with_oidc)]
async fn oidc_signs_in_only_a_linked_provider_id_never_an_email(app: Application) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let fake = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-1")
            .name("Ada")
            .verified_email("ada@example.com"),
    );

    // Same email, but the provider id is not linked: refused.
    let refused = app.get("/auth/sign-in/oidc/google/callback").await;
    refused.assert_redirect_to("/auth/sign-in");

    // Linked by provider id: signed in.
    app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSignInCreationService::link(
        user_id, "google", "google-1",
    )
    .await?;
    let signed_in = app.get("/auth/sign-in/oidc/google/callback").await;
    signed_in.assert_redirect_to("/app");
    drop(fake);
    Ok(())
}

#[laravel::test(app = app_with_oidc)]
async fn the_fake_oidc_provider_signs_in_as_a_chosen_user_without_an_outside_service(app: Application) {
    user_with_password("ada@example.com", false).await;
    app.get("/dev/oidc").await.assert_ok();
    let signed_in = app.post("/dev/oidc").form([("email", "ada@example.com")]).await;
    signed_in.assert_redirect_to("/app");
    app.get("/app/cars").with_cookies_from(&signed_in).await.assert_ok();
    // An email nobody has gets the same refusal as any other failed sign-in.
    app.post("/dev/oidc")
        .form([("email", "nobody@example.com")])
        .await
        .assert_redirect_to("/auth/sign-in");
}

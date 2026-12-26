//! Signing in with OpenID Connect: the fake provider of development, the providers (those of the deployment and the ones added), and the flow against a
//! test provider with no outside service.

mod email_domains;
mod flow;
mod overview;
mod providers;

use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

fn app_with_oidc() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,magic_link,oidc")])
        .create()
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

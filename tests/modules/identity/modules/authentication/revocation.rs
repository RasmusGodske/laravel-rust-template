use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn revoking_a_session_makes_the_next_request_fail(app: Application) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.get("/app/cars").with_cookies_from(&response).await.assert_ok();

    let actor = app::modules::identity::modules::actor::Actor::user(user_id);
    app::modules::identity::modules::authentication::UserSessionUpdateOnBehalfService::new(&actor)
        .revoke_everything_of_user(user_id)
        .await
        .unwrap();

    app.get("/app/cars")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/auth/sign-in");
    Ok(())
}

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn every_response_carries_a_request_id_and_one_from_the_caller_is_kept(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    app.get("/auth/sign-in").await.assert_header_present("x-request-id");
    app.get("/app/cars")
        .with_cookies_from(&session)
        .await
        .assert_header_present("x-request-id");
    app.get("/no-such-page").await.assert_header_present("x-request-id");
    app.get("/auth/sign-in")
        .header("x-request-id", "req-from-the-load-balancer")
        .await
        .assert_header("x-request-id", "req-from-the-load-balancer");
}

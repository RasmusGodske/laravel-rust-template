mod pages;
mod service_account_tokens;

use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_token_signs_requests_until_revoked_expired_or_its_user_disabled(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::actor::Actor;
    use app::modules::identity::modules::api_token::{
        ApiTokenCreationOnBehalfService, ApiTokenDeletionOnBehalfService, ApiTokenInput,
    };
    use app::modules::identity::modules::user::{UserDeletionOnBehalfService, UserUpdateOnBehalfService};

    let user_id = user_with_password("ada@example.com", false).await;
    let admin_id = user_with_password("root@example.com", true).await;
    let actor = Actor::user(user_id);
    let made = ApiTokenCreationOnBehalfService::new(&actor)
        .create(ApiTokenInput {
            name: "ci".into(),
            expires_in_days: 1,
            service_account_id: None,
        })
        .await
        .unwrap();

    app.get("/api/v1/cars").token(&made.secret).await.assert_ok();
    app.get("/api/v1/cars")
        .token("tok_not-the-secret")
        .await
        .assert_unauthorized();

    // The database holds the hash of the secret, never the secret.
    let stored: Vec<String> = laravel::db::table("api_tokens").pluck("token_hash").await?;
    assert!(stored.iter().all(|hash| hash != &made.secret));

    // A token acts for the user and is refused once the user is disabled.
    let admin = Actor::user(admin_id);
    UserDeletionOnBehalfService::new(&admin).disable(user_id).await.unwrap();
    app.get("/api/v1/cars").token(&made.secret).await.assert_unauthorized();
    UserUpdateOnBehalfService::new(&admin).enable(user_id).await.unwrap();

    // Revoked and expired tokens are refused.
    ApiTokenDeletionOnBehalfService::new(&actor)
        .revoke(made.token.id.parse().unwrap())
        .await
        .unwrap();
    app.get("/api/v1/cars").token(&made.secret).await.assert_unauthorized();

    let second = ApiTokenCreationOnBehalfService::new(&actor)
        .create(ApiTokenInput {
            name: "again".into(),
            expires_in_days: 1,
            service_account_id: None,
        })
        .await
        .unwrap();
    app.get("/api/v1/cars").token(&second.secret).await.assert_ok();
    app.travel(25.hours());
    app.get("/api/v1/cars")
        .token(&second.secret)
        .await
        .assert_unauthorized();
    Ok(())
}

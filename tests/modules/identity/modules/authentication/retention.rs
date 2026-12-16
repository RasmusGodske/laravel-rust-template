use app::modules::identity::modules::authentication::modules::factor::{
    FactorCreationService, FactorKind, FactorUseCreationService,
};
use app::modules::identity::modules::authentication::{LinkPurpose, LinkTokenCreationService, RetentionRun};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn records_are_deleted_when_their_time_is_up_and_not_before(app: Application) -> laravel::Result<()> {
    let person = user_with_password("ada@example.com", false).await;
    sign_in(&app, "ada@example.com").await;
    let factor = FactorCreationService::create(person, FactorKind::EmailCode, "Ada's mail").await?;
    FactorUseCreationService::succeeded(
        person,
        factor,
        FactorKind::EmailCode,
        None,
        None,
        Some("203.0.113.9".into()),
    )
    .await?;

    LinkTokenCreationService::issue(person, LinkPurpose::SignIn).await?;
    assert_eq!(laravel::db::table("link_tokens").count().await?, 1);

    // Past the time addresses are blanked, still inside the time records are kept: the rows stay.
    app.travel(100.days());
    RetentionRun::now_for_test().await?;
    assert!(laravel::db::table("sign_in_log").count().await? > 0);
    assert_eq!(laravel::db::table("factor_uses").count().await?, 1);
    assert_eq!(
        laravel::db::table("link_tokens").count().await?,
        1,
        "inside its time the link is kept"
    );

    // Past it, they go.
    app.travel(300.days());
    let run = RetentionRun::now_for_test().await?;
    assert!(run.deleted_count > 0);
    assert_eq!(laravel::db::table("sign_in_log").count().await?, 0);
    assert_eq!(laravel::db::table("factor_uses").count().await?, 0);
    assert_eq!(laravel::db::table("factor_changes").count().await?, 0);
    assert_eq!(
        laravel::db::table("link_tokens").count().await?,
        0,
        "past its time the link goes"
    );
    Ok(())
}

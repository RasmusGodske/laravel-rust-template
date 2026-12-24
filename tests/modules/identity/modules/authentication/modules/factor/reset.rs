use app::modules::identity::modules::authentication::modules::factor::{
    FactorCreationService, FactorKind, FactorQueryService, FactorResetUpdateService,
};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_resets_one_factor_the_person_is_signed_out_and_told_by_email(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let person = user_with_password("ada@example.com", false).await;
    let phone = FactorCreationService::create(person, FactorKind::EmailCode, "Ada's mail").await?;
    FactorCreationService::create(person, FactorKind::EmailLink, "Links").await?;
    let ada = sign_in(&app, "ada@example.com").await;
    app.get("/app/cars").with_cookies_from(&ada).await.assert_ok();

    // The admin has no factor of their own, so a fresh sign-in counts as verified.
    let admin = sign_in(&app, "root@example.com").await;
    let target = format!("/app/settings/users/{person}/factors/reset");
    app.post(&target)
        .with_cookies_from(&admin)
        .form([("factor_id", phone.to_string().as_str())])
        .await;

    let left = FactorQueryService::active_of_kind(person, FactorKind::EmailLink).await?;
    assert!(left.is_some(), "only the named factor is retired");
    assert!(
        FactorQueryService::active_of_kind(person, FactorKind::EmailCode)
            .await?
            .is_none()
    );
    app.get("/app/cars")
        .with_cookies_from(&ada)
        .await
        .assert_redirect_to("/auth/sign-in");
    let mail = OutboundMailService::sent_to("ada@example.com").await?;
    assert!(mail.iter().any(|mail| mail.body.contains("Test Admin")));
    // The history stays: one change says it was reset, and by whom.
    let changes = laravel::db::table("factor_changes")
        .filter(laravel::db::col("change").eq("reset"))
        .count()
        .await?;
    assert_eq!(changes, 1);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_with_a_factor_must_verify_before_resetting_anyone(app: Application) -> laravel::Result<()> {
    let admin_id = user_with_password("root@example.com", true).await;
    let person = user_with_password("ada@example.com", false).await;
    FactorCreationService::create(person, FactorKind::EmailCode, "Ada's mail").await?;
    FactorCreationService::create(admin_id, FactorKind::EmailCode, "Root's mail").await?;
    let admin = sign_in(&app, "root@example.com").await;

    let refused = app
        .post(format!("/app/settings/users/{person}/factors/reset"))
        .with_cookies_from(&admin)
        .await;
    refused.assert_status(403);
    assert!(
        FactorQueryService::active_of_kind(person, FactorKind::EmailCode)
            .await?
            .is_some()
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_server_command_resets_everything_without_anyone_to_ask(_app: Application) -> laravel::Result<()> {
    let person = user_with_password("root@example.com", true).await;
    FactorCreationService::create(person, FactorKind::EmailCode, "Mail").await?;
    FactorCreationService::create(person, FactorKind::EmailLink, "Links").await?;

    let outcome = FactorResetUpdateService::reset(None, person, &[], None).await?;

    assert_eq!(outcome.retired, 2);
    assert!(FactorQueryService::active_kinds(person).await?.is_empty());
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn erasing_a_person_forgets_their_factors(_app: Application) -> laravel::Result<()> {
    let person = user_with_password("ada@example.com", false).await;
    FactorCreationService::create(person, FactorKind::EmailCode, "Ada's mail").await?;
    app::modules::identity::modules::authentication::modules::factor::FactorDeletionService::forget_user(person)
        .await?;
    assert_eq!(laravel::db::table("factors").count().await?, 0);
    assert_eq!(laravel::db::table("factor_changes").count().await?, 0);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn verifying_with_a_factor_lets_the_admin_reset(app: Application) -> laravel::Result<()> {
    let admin_id = user_with_password("root@example.com", true).await;
    let person = user_with_password("ada@example.com", false).await;
    FactorCreationService::create(person, FactorKind::EmailLink, "Ada's links").await?;
    FactorCreationService::create(admin_id, FactorKind::EmailCode, "Root's mail").await?;
    let admin = sign_in(&app, "root@example.com").await;

    app.post("/app/settings/security/verify/challenge")
        .with_cookies_from(&admin)
        .form([("kind", "email_code")])
        .await;
    let mail = OutboundMailService::sent_to("root@example.com").await?;
    let code = mail
        .iter()
        .flat_map(|mail| mail.body.split_whitespace())
        .map(|word| word.trim_end_matches('.'))
        .find(|word| word.len() == 6 && word.chars().all(|c| c.is_ascii_digit()))
        .expect("a code was mailed")
        .to_owned();
    app.post("/app/settings/security/verify")
        .with_cookies_from(&admin)
        .form([("kind", "email_code"), ("code", code.as_str())])
        .await;

    app.post(format!("/app/settings/users/{person}/factors/reset"))
        .with_cookies_from(&admin)
        .await
        .assert_redirect_to(format!("/app/settings/users/{person}/factors"));
    assert!(FactorQueryService::active_kinds(person).await?.is_empty());
    Ok(())
}

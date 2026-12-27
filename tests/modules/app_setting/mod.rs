//! Settings that the deployment, an admin or a default can set: the order they are read in, the rule each keeps, and a secret kept encrypted and never shown.
//! The settings tested here are declared by this test, as any module declares its own.

use app::modules::app_setting::{
    AppSettingDeclaration, AppSettingError, AppSettingQueryOnBehalfService, AppSettingQueryService, AppSettingSource,
    AppSettingUpdateOnBehalfService,
};
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

fn check_colour(value: &str) -> Option<&'static str> {
    (!["red", "green"].contains(&value)).then_some("app-setting-refusal-reason-only-an-admin")
}

fn nothing_to_check(_value: &str) -> Option<&'static str> {
    None
}

inventory::submit! {
    AppSettingDeclaration { name: "test.colour", environment_name: "TEST_COLOUR", default_value: || "red".to_owned(), secret: false, check: check_colour }
}
inventory::submit! {
    AppSettingDeclaration { name: "test.fixed", environment_name: "TEST_FIXED", default_value: String::new, secret: false, check: nothing_to_check }
}
inventory::submit! {
    AppSettingDeclaration { name: "test.secret", environment_name: "TEST_SECRET", default_value: String::new, secret: true, check: nothing_to_check }
}

fn app_with_the_deployment_setting_one() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("TEST_FIXED", "from-the-environment"),
            ("TEST_SECRET", "the-deployments-secret"),
        ])
        .create()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_setting_is_the_default_until_an_admin_saves_it_and_a_rule_keeps_a_bad_value_out(
    _app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let read = || async { AppSettingQueryService::read("test.colour").await };
    assert_eq!(
        (read().await?.value.as_str(), read().await?.source),
        ("red", AppSettingSource::Default)
    );

    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![("test.colour", "green".to_owned())])
        .await?;
    assert_eq!(
        (read().await?.value.as_str(), read().await?.source),
        ("green", AppSettingSource::Saved)
    );

    // A value that breaks the rule saves nothing, and neither does anything saved with it.
    let refused = AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![
            ("test.fixed", "x".to_owned()),
            ("test.colour", "plaid".to_owned()),
        ])
        .await;
    assert!(matches!(
        refused,
        Err(AppSettingError::Invalid {
            name: "test.colour",
            ..
        })
    ));
    assert_eq!(read().await?.value, "green");
    assert!(AppSettingQueryService::read("test.fixed").await?.value.is_empty());
    // A name no module declared is an error, not a silent nothing.
    assert!(matches!(
        AppSettingQueryService::read("nobody.declared").await,
        Err(AppSettingError::NotDeclared(_))
    ));
    // Saved changes are in the activity, by name and never by value.
    let entries: Vec<String> = laravel::db::table("activity_entries").pluck("event_key").await?;
    assert_eq!(
        entries
            .iter()
            .filter(|key| key.as_str() == "app_setting.changed")
            .count(),
        1
    );
    Ok(())
}

#[laravel::test(app = app_with_the_deployment_setting_one)]
async fn what_the_deployment_sets_wins_and_is_never_written_and_a_secret_is_encrypted_and_never_shown(
    _app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let fixed = AppSettingQueryService::read("test.fixed").await?;
    assert_eq!(
        (fixed.value.as_str(), fixed.source),
        ("from-the-environment", AppSettingSource::Deployment)
    );
    assert!(AppSettingQueryService::is_set_by_deployment("test.fixed")?);
    assert!(!AppSettingQueryService::is_set_by_deployment("test.colour")?);

    // Saving what the deployment sets writes nothing; saving what it leaves open writes it.
    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![
            ("test.fixed", "from-an-admin".to_owned()),
            ("test.colour", "green".to_owned()),
        ])
        .await?;
    let saved: Vec<String> = laravel::db::table("app_settings").pluck("name").await?;
    assert_eq!(saved, ["test.colour"]);
    assert_eq!(
        AppSettingQueryService::read("test.fixed").await?.value,
        "from-the-environment"
    );

    // The rows a page shows say where each comes from, and a secret is only "set".
    let rows = AppSettingQueryOnBehalfService::new(&admin)
        .rows(&["test.fixed", "test.secret", "test.colour"])
        .await?;
    assert_eq!(rows[0].source, "deployment");
    assert_eq!(
        (rows[1].is_secret, rows[1].is_set, rows[1].value.as_str()),
        (true, true, "")
    );
    assert_eq!((rows[2].source.as_str(), rows[2].value.as_str()), ("saved", "green"));
    assert!(!format!("{rows:?}").contains("the-deployments-secret"));
    assert!(!format!("{:?}", AppSettingQueryService::read("test.secret").await?).contains("the-deployments-secret"));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_saved_secret_is_kept_encrypted_is_never_in_a_row_and_an_empty_one_leaves_it_as_it_is(
    _app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![("test.secret", "a-saved-secret-value-kept-safe".to_owned())])
        .await?;
    let kept: String = laravel::db::table("app_settings")
        .pluck("secret_value_encrypted")
        .await?
        .remove(0);
    let plain: String = laravel::db::table("app_settings").pluck("value").await?.remove(0);
    assert!(
        !kept.contains("a-saved-secret-value-kept-safe") && plain.is_empty(),
        "the secret is kept in the clear"
    );
    assert_eq!(
        AppSettingQueryService::read("test.secret").await?.value,
        "a-saved-secret-value-kept-safe"
    );

    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![("test.secret", String::new())])
        .await?;
    assert_eq!(
        AppSettingQueryService::read("test.secret").await?.value,
        "a-saved-secret-value-kept-safe"
    );
    let rows = AppSettingQueryOnBehalfService::new(&admin)
        .rows(&["test.secret"])
        .await?;
    assert!(!format!("{rows:?}").contains("a-saved-secret-value-kept-safe"));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn only_an_admin_sees_or_changes_settings(_app: Application) -> laravel::Result<()> {
    let normal = Actor::user(user_with_password("ada@example.com", false).await);
    assert!(matches!(
        AppSettingQueryOnBehalfService::new(&normal)
            .rows(&["test.colour"])
            .await,
        Err(AppSettingError::Refused(_))
    ));
    assert!(matches!(
        AppSettingUpdateOnBehalfService::new(&normal)
            .save_many(vec![("test.colour", "green".to_owned())])
            .await,
        Err(AppSettingError::Refused(_))
    ));
    assert_eq!(laravel::db::table("app_settings").count().await?, 0);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn saving_the_value_that_is_already_in_force_writes_nothing_and_adds_no_activity(
    _app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let changed_entries = || async {
        let entries: Vec<String> = laravel::db::table("activity_entries").pluck("event_key").await?;
        Ok::<usize, laravel::Error>(
            entries
                .iter()
                .filter(|key| key.as_str() == "app_setting.changed")
                .count(),
        )
    };

    // The default is in force: sending it does not turn it into a saved value.
    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![("test.colour", "red".to_owned())])
        .await?;
    assert_eq!(
        AppSettingQueryService::read("test.colour").await?.source,
        AppSettingSource::Default
    );
    assert_eq!(changed_entries().await?, 0);

    // A saved value sent again is not written again either.
    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![("test.colour", "green".to_owned())])
        .await?;
    AppSettingUpdateOnBehalfService::new(&admin)
        .save_many(vec![("test.colour", "green".to_owned())])
        .await?;
    assert_eq!(changed_entries().await?, 1);
    Ok(())
}

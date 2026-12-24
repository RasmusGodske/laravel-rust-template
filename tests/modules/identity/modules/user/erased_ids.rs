use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::identity::modules::user::UserDeletionOnBehalfService;
use laravel::testing::prelude::*;

fn list_path() -> String {
    static PATH: std::sync::OnceLock<String> = std::sync::OnceLock::new();
    PATH.get_or_init(|| {
        std::env::temp_dir()
            .join(format!("erased-ids-{}.txt", laravel::str::uuid()))
            .to_string_lossy()
            .into_owned()
    })
    .clone()
}

fn app_with_list() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("ERASED_USER_IDS_FILE", list_path())
        .create()
}

#[laravel::test(app = app_with_list)]
async fn an_erasure_goes_on_the_list_and_a_restore_that_brings_the_person_back_is_undone(
    app: Application,
) -> laravel::Result<()> {
    let admin = user_with_password("root@example.com", true).await;
    let person = user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "root@example.com").await;

    app.post(format!("/app/settings/users/{person}/erase"))
        .with_cookies_from(&session)
        .await;
    let listed = std::fs::read_to_string(list_path()).unwrap();
    assert!(listed.contains(&person.to_string()), "the id is on the list");
    assert!(
        !listed.contains("ada@example.com"),
        "the list holds ids and dates, never a name"
    );

    // Nothing to do while the database agrees with the list.
    assert_eq!(
        UserDeletionOnBehalfService::new(&Actor::user(admin))
            .reapply_erasures()
            .await?,
        0
    );

    // A person on the list who is not erased in the database (a restore brought them back) is erased again.
    let back = user_with_password("grace@example.com", false).await;
    std::fs::write(list_path(), format!("{listed}{back} 2026-12-16\n")).unwrap();
    assert_eq!(
        UserDeletionOnBehalfService::new(&Actor::user(admin))
            .reapply_erasures()
            .await?,
        1
    );
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("email").eq("grace@example.com"))
            .count()
            .await?,
        0
    );
    Ok(())
}

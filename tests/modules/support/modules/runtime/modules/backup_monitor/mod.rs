use app::modules::support::modules::runtime::modules::backup_monitor::{
    BackupCheckService, BackupVerdict, RestorePoint,
};
use laravel::http::client;
use laravel::testing::prelude::*;

const NOW: i64 = 1_800_000_000;

fn app_with_defaults() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("BACKUP_MAX_AGE_MINUTES", "60")
        .with_env("MONITOR_CHECK_IN_URL", "https://monitor.example.com/ping/abc")
        .create()
}

fn app_left_to_provider() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("BACKUP_MONITORED_BY_PROVIDER", "true")
        .create()
}

use app::modules::support::modules::runtime::modules::backup_monitor::BackupVerdictQueryService;

#[laravel::test(app = app_with_defaults)]
async fn a_young_restore_point_is_fine_and_an_old_one_is_not(_app: Application) {
    assert_eq!(
        BackupVerdictQueryService::judge(RestorePoint::At(NOW - 10 * 60), NOW),
        BackupVerdict::Fresh { age_minutes: 10 }
    );
    assert_eq!(
        BackupVerdictQueryService::judge(RestorePoint::At(NOW - 3 * 3600), NOW),
        BackupVerdict::Stale {
            age_minutes: 180,
            max_minutes: 60
        }
    );
    assert_eq!(
        BackupVerdictQueryService::judge(RestorePoint::At(0), NOW),
        BackupVerdict::Missing
    );
}

#[laravel::test(app = app_with_defaults)]
async fn a_database_that_cannot_say_is_an_error_until_someone_decides_who_watches(_app: Application) {
    assert_eq!(
        BackupVerdictQueryService::judge(RestorePoint::Unknown, NOW),
        BackupVerdict::Unwatched
    );
    assert!(
        BackupVerdict::Unwatched
            .problem()
            .unwrap()
            .contains("BACKUP_MONITORED_BY_PROVIDER")
    );
}

#[laravel::test(app = app_left_to_provider)]
async fn with_the_provider_watching_an_unknowable_restore_point_passes(_app: Application) {
    assert_eq!(
        BackupVerdictQueryService::judge(RestorePoint::Unknown, NOW),
        BackupVerdict::LeftToProvider
    );
}

#[laravel::test(app = app_with_defaults)]
async fn a_stale_restore_point_fails_the_run_and_the_job_still_checks_in(_app: Application) {
    let http = client::fake();
    let stale = RestorePoint::At(laravel::now().timestamp().as_second() - 5 * 3600);

    let result = BackupCheckService::run(Some(stale)).await;

    assert!(result.is_err(), "a stale restore point must fail the command");
    http.assert_sent(|request| request.url() == "https://monitor.example.com/ping/abc/backups-check");
}

#[laravel::test(app = app_with_defaults)]
async fn a_fresh_restore_point_passes_and_checks_in(_app: Application) -> laravel::Result<()> {
    let http = client::fake();
    let fresh = RestorePoint::At(laravel::now().timestamp().as_second() - 60);

    assert!(matches!(
        BackupCheckService::run(Some(fresh)).await?,
        BackupVerdict::Fresh { .. }
    ));
    http.assert_sent(|request| request.url().ends_with("/backups-check"));
    Ok(())
}

#[laravel::test(app = app_with_defaults)]
async fn the_sqlite_of_development_and_tests_has_nothing_to_check(_app: Application) -> laravel::Result<()> {
    assert_eq!(BackupCheckService::run(None).await?, BackupVerdict::NotApplicable);
    Ok(())
}

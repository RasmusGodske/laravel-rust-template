use std::collections::BTreeMap;

use app::modules::support::modules::runtime::modules::app_version::AppVersion;
use app::modules::support::modules::runtime::modules::error_tracking::{
    ErrorDsn, ErrorReportCreationService, ErrorReportInput, ErrorTrackingService, KnownError, KnownErrorQueryService,
    MonitorCheckInService,
};
use laravel::http::client;
use laravel::testing::prelude::*;

fn failure() -> ErrorReportInput {
    ErrorReportInput {
        status: 500,
        messages: vec![
            "could not charge ada@example.com with token abcdefghijklmnopqrstuvwxyz0123".to_owned(),
            "connection refused".to_owned(),
        ],
        location: Some("src/modules/car/services/car_update_service.rs:42".to_owned()),
        context: BTreeMap::from([
            ("actor_id".to_owned(), "0192f6a0-0000-7000-8000-000000000001".to_owned()),
            ("email".to_owned(), "ada@example.com".to_owned()),
            ("cookie".to_owned(), "session=secret".to_owned()),
        ]),
    }
}

#[test]
fn a_dsn_is_taken_apart_and_a_bad_one_is_nothing() {
    let dsn = ErrorDsn::parse("https://abc123@tracker.example.com/42").unwrap();
    assert_eq!(dsn.key, "abc123");
    assert_eq!(dsn.store_url, "https://tracker.example.com/api/42/store/");
    assert!(ErrorDsn::parse("not a dsn").is_none());
    assert!(ErrorDsn::parse("ftp://k@h/1").is_none());
}

#[test]
fn a_report_carries_version_actor_and_place_and_nothing_personal() {
    let report = ErrorReportCreationService::build(&failure(), "production", "id".to_owned(), "2026-12-15".to_owned());
    let text = serde_json::to_string(&report).unwrap();

    assert_eq!(report.release, AppVersion::current().version);
    assert_eq!(report.tags.actor_id, "0192f6a0-0000-7000-8000-000000000001");
    assert!(report.tags.location.ends_with("car_update_service.rs:42"));
    for personal in ["ada@example.com", "session=secret", "abcdefghijklmnopqrstuvwxyz0123"] {
        assert!(!text.contains(personal), "{personal} reached the report");
    }
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_report_is_posted_to_the_tracker_with_the_key_and_no_personal_data(_app: Application) {
    let http = client::fake();
    let dsn = ErrorDsn::parse("https://abc123@tracker.example.com/42").unwrap();

    ErrorTrackingService::send(&failure(), "production", &dsn).await;

    http.assert_sent_count(1);
    http.assert_sent(|request| {
        request.url().contains("tracker.example.com/api/42/store/")
            && request
                .header("x-sentry-auth")
                .is_some_and(|auth| auth.contains("sentry_key=abc123"))
            && !String::from_utf8_lossy(request.body()).contains("ada@example.com")
    });
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn without_a_key_nothing_leaves_the_app(_app: Application) {
    let http = client::fake();

    ErrorTrackingService::report(&laravel::abort(500));
    tokio::task::yield_now().await;

    http.assert_nothing_sent();
}

#[test]
fn a_known_error_is_left_alone_until_its_end_date_then_alerts_again() {
    let list = vec![KnownError {
        contains: "connection refused".to_owned(),
        why: "the mail provider is down until their fix".to_owned(),
        who: "ops".to_owned(),
        until: "2026-12-31".to_owned(),
    }];
    let messages = vec!["send failed: connection refused".to_owned()];

    assert!(KnownErrorQueryService::is_known_in(&list, &messages, "2026-12-15"));
    assert!(KnownErrorQueryService::is_known_in(&list, &messages, "2026-12-31"));
    assert!(!KnownErrorQueryService::is_known_in(&list, &messages, "2027-01-01"));
    assert!(!KnownErrorQueryService::is_known_in(
        &list,
        &["something else".to_owned()],
        "2026-12-15"
    ));
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn what_is_not_a_problem_is_an_outcome_and_never_reported(app: Application) {
    // A page that does not exist, a link nobody issued, a wrong password and a form that is not valid.
    app.get("/a-page-nobody-wrote")
        .await
        .assert_not_found()
        .assert_nothing_reported();
    app.get("/auth/sign-in/magic-link/a-token-nobody-issued")
        .await
        .assert_nothing_reported();
    app.post("/auth/sign-in/password")
        .form([("email", "nobody@example.com"), ("password", "wrong-password")])
        .await
        .assert_redirect_to("/auth/sign-in")
        .assert_nothing_reported();
    app.post("/auth/sign-in/password")
        .form([("email", "")])
        .await
        .assert_nothing_reported();
    app.get("/app/cars")
        .await
        .assert_redirect_to("/auth/sign-in")
        .assert_nothing_reported();
}

fn app_with_monitor() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("MONITOR_CHECK_IN_URL", "https://monitor.example.com/ping/abc")
        .create()
}

#[laravel::test(app = app_with_monitor)]
async fn a_watched_job_checks_in_when_a_monitor_is_set(_app: Application) {
    let http = client::fake();

    MonitorCheckInService::check_in("retention").await;

    http.assert_sent(|request| request.url() == "https://monitor.example.com/ping/abc/retention");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn without_a_monitor_a_job_checks_in_nowhere(_app: Application) {
    let http = client::fake();

    MonitorCheckInService::check_in("retention").await;

    http.assert_nothing_sent();
}

#[laravel::test(app = app_with_monitor)]
async fn the_retention_job_checks_in_when_it_has_run(_app: Application) -> laravel::Result<()> {
    let http = client::fake();

    app::modules::identity::modules::authentication::RetentionJob::scheduled()
        .dispatch()
        .await?;

    http.assert_sent(|request| request.url().ends_with("/retention"));
    Ok(())
}

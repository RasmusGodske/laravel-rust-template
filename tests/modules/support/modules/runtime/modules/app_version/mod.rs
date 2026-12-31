use app::modules::support::modules::runtime::modules::app_version::AppVersion;
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_version_endpoint_names_the_build_and_every_response_carries_it(app: Application) {
    let current = AppVersion::current();
    let response = app.get("/api/version").await;
    response.assert_ok();
    assert_eq!(response.json()["version"], current.version);
    assert_eq!(response.json()["commit"], current.commit);
    response.assert_header("x-app-version", current.version);
    app.get("/auth/sign-in")
        .await
        .assert_header("x-app-version", current.version);
}

#[test]
fn a_build_outside_the_pipeline_says_so() {
    // Cargo sets APP_VERSION only in the release pipeline; elsewhere the fallback is a version no release can have.
    if std::env::var("APP_VERSION").is_err() {
        assert_eq!(AppVersion::current().version, "0.0.0-dev");
    }
}

#[test]
fn the_name_the_framework_gives_when_none_is_set_is_told_from_one_that_was() {
    assert!(AppVersion::is_the_unset_app_name("Laravel"));
    assert!(AppVersion::is_the_unset_app_name(" "));
    assert!(!AppVersion::is_the_unset_app_name("App"));
    assert!(!AppVersion::is_the_unset_app_name("Bookings"));
}

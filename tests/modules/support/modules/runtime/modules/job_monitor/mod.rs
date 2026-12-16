use app::modules::support::modules::runtime::modules::job_monitor::MonitorCheckInService;
use laravel::http::client;
use laravel::testing::prelude::*;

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

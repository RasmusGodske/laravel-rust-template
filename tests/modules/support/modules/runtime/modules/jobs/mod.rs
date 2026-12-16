use app::modules::activity::ActivityQueryOnBehalfService;
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::{RetentionJob, RetentionRun};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::support::modules::runtime::modules::jobs::{ContextJob, JobContext, ScheduleContextJob, dispatch};
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

#[test]
fn a_context_has_an_actor_exactly_when_someone_triggered_the_job() {
    let scheduled = RetentionJob::scheduled();
    assert!(scheduled.context().actor().is_none());
    assert_eq!(scheduled.context().started_by(), "the schedule");

    let actor = Actor::anonymous();
    let triggered = RetentionJob::triggered_by(actor);
    assert_eq!(triggered.context().actor(), Some(&actor));
    assert_eq!(triggered.context(), &JobContext::triggered_by(actor));
}

#[test]
#[should_panic(expected = "a scheduled job has none")]
fn the_schedule_refuses_a_job_that_has_an_actor() {
    let mut schedule = laravel::schedule::Schedule::default();
    schedule.scheduled_job(RetentionJob::triggered_by(Actor::anonymous()));
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_retention_job_gives_the_same_result_when_run_twice(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    sign_in(&app, "ada@example.com").await;
    app.travel(100.days());

    let first = RetentionRun::now_for_test().await?;
    let second = RetentionRun::now_for_test().await?;
    assert!(
        first.session_count + first.log_row_count > 0,
        "the first run should blank something"
    );
    assert_eq!(
        second,
        RetentionRun {
            session_count: 0,
            log_row_count: 0,
            deleted_count: 0
        },
        "the second run has nothing left to blank"
    );

    // Nothing is left holding an address or a browser.
    let held = laravel::db::table("user_sessions")
        .filter(laravel::db::col("ip_address").is_not_null())
        .count()
        .await?;
    assert_eq!(held, 0);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_scheduled_run_names_the_job_and_no_actor(app: Application) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    sign_in(&app, "root@example.com").await;
    app.travel(100.days());
    app.job(RetentionJob::scheduled()).await.assert_succeeded();

    let entries = ActivityQueryOnBehalfService::new(&admin)
        .done_by_performer("retention")
        .await?;
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].principal_kind, "none");
    assert_eq!(entries[0].performer_kind, "schedule");
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_same_job_started_by_a_person_names_the_person(app: Application) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    sign_in(&app, "root@example.com").await;
    app.travel(100.days());
    app.job(RetentionJob::triggered_by(admin)).await.assert_succeeded();

    let entries = ActivityQueryOnBehalfService::new(&admin)
        .done_by(admin.user_id().unwrap())
        .await?;
    assert!(
        entries
            .iter()
            .any(|entry| entry.event_key == "authentication.retention_ran" && entry.performer_kind == "user"),
        "{entries:?}"
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_job_can_be_queued_through_the_one_dispatch(_app: Application) -> laravel::Result<()> {
    let queues = laravel::queue::fake();
    dispatch(RetentionJob::scheduled()).await?;
    queues.assert_pushed::<RetentionJob>();
    Ok(())
}

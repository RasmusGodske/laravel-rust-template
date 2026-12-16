use super::{BackupVerdictQueryService, RestorePointQueryService};
use crate::modules::support::modules::runtime::modules::backup_monitor::data::{BackupVerdict, RestorePoint};
use crate::modules::support::modules::runtime::modules::error_tracking::ErrorReporterService;
use crate::modules::support::modules::runtime::modules::job_monitor::MonitorCheckInService;

/// The watched job: judge the newest restore point, say it loudly when it is not good, and check in with the monitor either way.
pub struct BackupCheckService;

impl BackupCheckService {
    /// The key the job checks in under, and the name `scheduled-jobs.json` decides.
    pub const JOB: &'static str = "backups-check";

    /// Asks the database. `point` is for tests: `None` asks the real database.
    pub async fn run(point: Option<RestorePoint>) -> laravel::Result<BackupVerdict> {
        let point = match point {
            Some(point) => point,
            None => RestorePointQueryService::newest().await?,
        };
        let now = laravel::now().timestamp().as_second();
        let verdict = BackupVerdictQueryService::judge(point, now);
        MonitorCheckInService::check_in(Self::JOB).await;
        if let Some(problem) = verdict.problem() {
            // Through the error tracker, so a person is told; and an error, so the command exits non-zero.
            let error = laravel::abort_with(500, format!("backups: {problem}"));
            ErrorReporterService::report(&error);
            return Err(error);
        }
        Ok(verdict)
    }
}

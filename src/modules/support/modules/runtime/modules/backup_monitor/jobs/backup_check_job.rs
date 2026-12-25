//! The scheduled backup check. The schedule is not a person, so it runs with no actor; a person who wants to look uses
//! `backups:check`.

use laravel::queue::{Queueable, job};
use serde::{Deserialize, Serialize};

use crate::modules::support::modules::runtime::modules::backup_monitor::services::BackupCheckService;
use crate::modules::support::modules::runtime::modules::jobs::{ContextJob, JobContext};

/// Run by the schedule only. It reads the database's own record of its newest restore point and changes nothing.
#[derive(Queueable, Serialize, Deserialize)]
pub struct BackupCheckJob {
    context: JobContext<()>,
}

impl BackupCheckJob {
    /// Run by the schedule.
    #[must_use]
    pub fn scheduled() -> Self {
        Self {
            context: JobContext::scheduled(),
        }
    }
}

impl ContextJob for BackupCheckJob {
    type Actor = ();

    fn context(&self) -> &JobContext<()> {
        &self.context
    }
}

#[job]
impl BackupCheckJob {
    async fn handle(self) -> laravel::Result<()> {
        crate::log_event!(
            info,
            "backup_monitor.check_started",
            job = BackupCheckService::JOB,
            started_by = self.context.started_by(),
            "checking the newest restore point"
        );
        BackupCheckService::run(None).await?;
        Ok(())
    }
}

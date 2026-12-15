//! The retention job: blank IP addresses and browser info kept past the retention period.

use laravel::queue::{Queueable, job};
use serde::{Deserialize, Serialize};

use super::RetentionRun;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::error_tracking::MonitorCheckInService;
use crate::modules::support::modules::runtime::modules::jobs::{ContextJob, JobContext};

/// A job's own name is what an entry written for it says: the activity log reads "schedule: retention".
pub const RETENTION_JOB: &str = "retention";

/// Normally the schedule runs it; a person may start it too. Both are the same job, and the context says which.
#[derive(Queueable, Serialize, Deserialize)]
pub struct RetentionJob {
    context: JobContext<Actor>,
}

impl RetentionJob {
    /// Run by the schedule.
    #[must_use]
    pub fn scheduled() -> Self {
        Self {
            context: JobContext::scheduled(),
        }
    }

    /// Started by someone, who is then the one the entry names.
    #[must_use]
    pub fn triggered_by(actor: Actor) -> Self {
        Self {
            context: JobContext::triggered_by(actor),
        }
    }
}

impl ContextJob for RetentionJob {
    type Actor = Actor;

    fn context(&self) -> &JobContext<Actor> {
        &self.context
    }
}

#[job]
impl RetentionJob {
    async fn handle(self) -> laravel::Result<()> {
        RetentionRun::now(self.context.actor()).await?;
        // Watched: a missing check-in is how a job that stopped running is noticed.
        MonitorCheckInService::check_in(RETENTION_JOB).await;
        Ok(())
    }
}

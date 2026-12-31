//! The scheduled check of who a provider still lets in. The schedule is not a person, so it runs with no actor and calls the base services.

use laravel::queue::{Queueable, job};
use serde::{Deserialize, Serialize};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcSessionCheckService;
use crate::modules::support::modules::runtime::modules::jobs::{ContextJob, JobContext};

/// The job's own name, which the entry it writes carries: the activity log reads "schedule: oidc-session-check".
pub const OIDC_SESSION_CHECK_JOB: &str = "oidc-session-check";

/// Run by the schedule only: nobody starts it for someone.
#[derive(Queueable, Serialize, Deserialize)]
pub struct OidcSessionCheckJob {
    context: JobContext<()>,
}

impl OidcSessionCheckJob {
    /// Run by the schedule.
    #[must_use]
    pub fn scheduled() -> Self {
        Self {
            context: JobContext::scheduled(),
        }
    }
}

impl ContextJob for OidcSessionCheckJob {
    type Actor = ();

    fn context(&self) -> &JobContext<()> {
        &self.context
    }
}

#[job]
impl OidcSessionCheckJob {
    async fn handle(self) -> laravel::Result<()> {
        let run = OidcSessionCheckService::run().await?;
        crate::log_event!(
            info,
            "oidc.session_check_run",
            job = OIDC_SESSION_CHECK_JOB,
            started_by = self.context.started_by(),
            still_let_in_count = run.still_let_in_count,
            ended_count = run.ended_count,
            unknown_count = run.unknown_count,
            forgotten_count = run.forgotten_count,
            "people the provider was asked about"
        );
        Ok(())
    }
}

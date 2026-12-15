//! The scheduled re-encryption: walks the encrypted columns to the current key. The schedule is not a person, so it runs with no
//! actor and calls the base services; a person who wants to run it by hand uses `protected-data:reencrypt`, as an administrator.

use laravel::queue::{Queueable, job};
use serde::{Deserialize, Serialize};

use crate::modules::support::modules::runtime::modules::jobs::{ContextJob, JobContext};
use crate::modules::support::modules::runtime::modules::protected_data::services::ProtectedDataUpdateService;

/// How many batches of 200 one run does; with nothing on a previous key it does nothing.
const BATCHES_PER_RUN: u32 = 50;

/// Run by the schedule only: `support` knows no actor, so there is no way to start it for someone.
#[derive(Queueable, Serialize, Deserialize)]
pub struct ProtectedDataReencryptJob {
    context: JobContext<()>,
}

impl ProtectedDataReencryptJob {
    /// Run by the schedule.
    #[must_use]
    pub fn scheduled() -> Self {
        Self {
            context: JobContext::scheduled(),
        }
    }
}

impl ContextJob for ProtectedDataReencryptJob {
    type Actor = ();

    fn context(&self) -> &JobContext<()> {
        &self.context
    }
}

#[job]
impl ProtectedDataReencryptJob {
    async fn handle(self) -> laravel::Result<()> {
        for _ in 0..BATCHES_PER_RUN {
            if !ProtectedDataUpdateService::reencrypt_batch(200).await? {
                break;
            }
        }
        Ok(())
    }
}

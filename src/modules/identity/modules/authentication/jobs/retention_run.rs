use super::retention_job::RETENTION_JOB;
use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::config::AuthenticationConfig;
use crate::modules::identity::modules::authentication::events::Retained;
use crate::modules::identity::modules::authentication::modules::factor::FactorUseUpdateService;
use crate::modules::identity::modules::authentication::services::{
    SignInAttemptUpdateService, SignInLogUpdateService, UserSessionUpdateService,
};

/// What a run blanked.
#[derive(Debug, PartialEq, Eq)]
pub struct RetentionRun {
    pub sessions: u64,
    pub log_rows: u64,
}

impl RetentionRun {
    /// Blanks what is past retention. Running it twice gives the same state: the second run has nothing left to blank.
    pub async fn now_for_test() -> laravel::Result<Self> {
        Self::now(None).await
    }

    /// The work is done by base services, which care about nobody. Who started the run, when someone did, is only recorded.
    pub(in crate::modules::identity::modules::authentication) async fn now(
        started_by: Option<&Actor>,
    ) -> laravel::Result<Self> {
        let days = laravel::config().section::<AuthenticationConfig>().retention_days;
        let sessions = UserSessionUpdateService::blank_older_than(days).await?;
        let log_rows = SignInLogUpdateService::blank_older_than(days).await?
            + SignInAttemptUpdateService::blank_older_than(days).await?
            + FactorUseUpdateService::blank_older_than(days).await?;
        if sessions + log_rows > 0 {
            let event = Retained {
                blanked: sessions + log_rows,
            };
            match started_by {
                Some(actor) => ActivityCreationService::record(actor, &event).await?,
                None => ActivityCreationService::record_by_schedule(RETENTION_JOB, &event).await?,
            }
        }
        Ok(Self { sessions, log_rows })
    }
}

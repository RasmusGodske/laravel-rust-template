use super::retention_job::RETENTION_JOB;
use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::config::AuthenticationConfig;
use crate::modules::identity::modules::authentication::events::Retained;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorRetentionService, FactorUseUpdateService,
};
use crate::modules::identity::modules::authentication::services::{
    LinkTokenDeletionService, SignInAttemptDeletionService, SignInAttemptUpdateService, SignInLogDeletionService,
    SignInLogUpdateService, UserSessionUpdateService,
};

/// What a run changed: rows blanked and rows deleted.
#[derive(Debug, PartialEq, Eq)]
pub struct RetentionRun {
    pub session_count: u64,
    pub log_row_count: u64,
    /// Rows that went because they are older than `AUTH_RECORD_DAYS`.
    pub deleted_count: u64,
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
        laravel::db::transaction(async |_| {
            let days = laravel::config().section::<AuthenticationConfig>().retention_days;
            let session_count = UserSessionUpdateService::blank_older_than(days).await?;
            let log_row_count = SignInLogUpdateService::blank_older_than(days).await?
                + SignInAttemptUpdateService::blank_older_than(days).await?
                + FactorUseUpdateService::blank_older_than(days).await?;
            let record_days = laravel::config().section::<AuthenticationConfig>().record_days;
            let deleted_count = SignInLogDeletionService::delete_older_than(record_days).await?
                + SignInAttemptDeletionService::delete_older_than(record_days).await?
                + LinkTokenDeletionService::delete_expired_older_than(record_days).await?
                + FactorRetentionService::delete_older_than(record_days).await?;
            if session_count + log_row_count + deleted_count > 0 {
                let event = Retained {
                    changed_count: session_count + log_row_count + deleted_count,
                };
                match started_by {
                    Some(actor) => ActivityCreationService::record(actor, &event).await?,
                    None => ActivityCreationService::record_by_schedule(RETENTION_JOB, &event).await?,
                }
            }
            Ok::<_, laravel::Error>(Self {
                session_count,
                log_row_count,
                deleted_count,
            })
        })
        .await
    }
}

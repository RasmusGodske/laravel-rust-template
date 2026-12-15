use laravel::console::{Console, command};

use crate::modules::support::modules::runtime::modules::backup_monitor::data::BackupVerdict;
use crate::modules::support::modules::runtime::modules::backup_monitor::services::{
    BackupCheckService, BackupVerdictQueryService,
};

/// Say how old the newest restore point is and fail loudly when it is older than `BACKUP_MAX_AGE_MINUTES`, missing, or unknowable with
/// nobody deciding who watches it. On the schedule every few minutes.
#[command("backups:check")]
pub(in crate::modules::support::modules::runtime::modules::backup_monitor) async fn check(
    console: &mut Console,
) -> laravel::Result<()> {
    match BackupCheckService::run(None).await? {
        BackupVerdict::NotApplicable => console.info("This database is not one that is backed up this way (development or tests): nothing to check."),
        BackupVerdict::LeftToProvider => console.info("The database cannot say how old its newest restore point is; the provider's own alert watches it (BACKUP_MONITORED_BY_PROVIDER=true)."),
        BackupVerdict::Fresh { age_minutes } => console.success(format!(
            "The newest restore point is {age_minutes} minutes old. Backups are kept {} days.",
            BackupVerdictQueryService::retention_days()
        )),
        _ => {}
    }
    Ok(())
}

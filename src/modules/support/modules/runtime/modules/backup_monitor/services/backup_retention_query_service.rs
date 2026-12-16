use crate::modules::support::modules::runtime::modules::backup_monitor::config::BackupMonitorConfig;

/// How long backups are kept, as the personal data register promises it.
pub(in crate::modules::support::modules::runtime::modules::backup_monitor) struct BackupRetentionQueryService;

impl BackupRetentionQueryService {
    /// How many days a backup is kept: what the personal data register says.
    pub(in crate::modules::support::modules::runtime::modules::backup_monitor) fn days() -> i64 {
        laravel::config().section::<BackupMonitorConfig>().retention_days
    }
}

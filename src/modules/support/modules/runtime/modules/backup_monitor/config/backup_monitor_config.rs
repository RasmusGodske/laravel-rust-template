use laravel::config::Section;

/// What the project promises about its backups, and how loudly the app says when the promise is broken.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::support::modules::runtime::modules::backup_monitor) struct BackupMonitorConfig {
    /// How old the newest restore point may be, in minutes, before `backups:check` fails.
    #[env("BACKUP_MAX_AGE_MINUTES", default = 60)]
    pub max_age_minutes: i64,

    /// The project decided that the provider's own alert watches the restore point, because the database cannot say how old it is.
    #[env("BACKUP_MONITORED_BY_PROVIDER", default = false)]
    pub monitored_by_provider: bool,

    /// How many days a backup is kept: the lifetime the personal data register states, and so the date an erasure is complete.
    #[env("BACKUP_RETENTION_DAYS", default = 30)]
    pub retention_days: i64,
}

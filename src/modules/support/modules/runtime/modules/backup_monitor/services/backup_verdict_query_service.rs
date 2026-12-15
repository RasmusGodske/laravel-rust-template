use crate::modules::support::modules::runtime::modules::backup_monitor::config::BackupMonitorConfig;
use crate::modules::support::modules::runtime::modules::backup_monitor::data::{BackupVerdict, RestorePoint};

/// Compares a restore point with the project's promise. Pure apart from reading the settings.
pub struct BackupVerdictQueryService;

impl BackupVerdictQueryService {
    /// `now` is seconds since the Unix epoch.
    pub fn judge(point: RestorePoint, now: i64) -> BackupVerdict {
        let settings = laravel::config();
        let config = settings.section::<BackupMonitorConfig>();
        match point {
            RestorePoint::NotApplicable => BackupVerdict::NotApplicable,
            RestorePoint::Unknown if config.monitored_by_provider => BackupVerdict::LeftToProvider,
            RestorePoint::Unknown => BackupVerdict::Unwatched,
            RestorePoint::At(0) => BackupVerdict::Missing,
            RestorePoint::At(seconds) => {
                let age_minutes = ((now - seconds) / 60).max(0);
                if age_minutes > config.max_age_minutes {
                    BackupVerdict::Stale {
                        age_minutes,
                        max_minutes: config.max_age_minutes,
                    }
                } else {
                    BackupVerdict::Fresh { age_minutes }
                }
            }
        }
    }

    /// How many days a backup is kept: what the personal data register says.
    pub fn retention_days() -> i64 {
        laravel::config().section::<BackupMonitorConfig>().retention_days
    }
}

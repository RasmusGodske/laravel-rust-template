//! What other modules may use: the check as a service, and the types a test builds a verdict from.

pub use crate::modules::support::modules::runtime::modules::backup_monitor::data::{BackupVerdict, RestorePoint};
pub use crate::modules::support::modules::runtime::modules::backup_monitor::jobs::BackupCheckJob;
pub use crate::modules::support::modules::runtime::modules::backup_monitor::services::{
    BackupCheckService, BackupVerdictQueryService,
};

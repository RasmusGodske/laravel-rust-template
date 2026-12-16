//! What other modules may use: the scheduled check. The rest is built on by this module's own tests and exists only where the test
//! helpers do (the `dev-tools` feature); the release image carries none of it.

pub use crate::modules::support::modules::runtime::modules::backup_monitor::jobs::BackupCheckJob;

#[cfg(feature = "dev-tools")]
pub use crate::modules::support::modules::runtime::modules::backup_monitor::data::{BackupVerdict, RestorePoint};
#[cfg(feature = "dev-tools")]
pub use crate::modules::support::modules::runtime::modules::backup_monitor::services::{
    BackupCheckService, BackupVerdictQueryService,
};

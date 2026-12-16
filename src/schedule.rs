//! Everything that runs on a timer, in one file, like the root routes file. A check fails on a
//! scheduled job registered anywhere else.

use laravel::schedule::{self, Schedule};

use crate::modules::identity::modules::authentication::RetentionJob;
use crate::modules::support::modules::runtime::modules::backup_monitor::BackupCheckJob;
use crate::modules::support::modules::runtime::modules::jobs::ScheduleContextJob;
use crate::modules::support::modules::runtime::modules::protected_data::ProtectedDataReencryptJob;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.scheduled_job(RetentionJob::scheduled()).daily();
    // Walks the encrypted columns to the current key a batch at a time; with nothing on a previous key it does nothing.
    schedule.scheduled_job(ProtectedDataReencryptJob::scheduled()).daily();
    // How old the newest database restore point is; fails loudly, through the error tracker, when it is too old or unknowable.
    schedule.scheduled_job(BackupCheckJob::scheduled()).every_five_minutes();
}

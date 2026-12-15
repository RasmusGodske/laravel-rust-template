//! Everything that runs on a timer, in one file, like the root routes file. A check fails on a
//! scheduled job registered anywhere else.

use laravel::schedule::{self, Schedule};

use crate::modules::identity::modules::authentication::RetentionJob;
use crate::modules::support::modules::runtime::modules::jobs::ScheduleContextJob;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.scheduled_job(RetentionJob::scheduled()).daily();
    // Walks the encrypted columns to the current key a batch at a time; with nothing on a previous key it does nothing.
    schedule.command("protected-data:reencrypt").daily();
}

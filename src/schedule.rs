//! Everything that runs on a timer, in one file, like the root routes file. A check fails on a
//! scheduled job registered anywhere else.

use laravel::schedule::{self, Schedule};

use crate::modules::identity::modules::authentication::RetentionJob;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcSessionCheckJob;
use crate::modules::support::modules::runtime::modules::backup_monitor::BackupCheckJob;
use crate::modules::support::modules::runtime::modules::jobs::ScheduleContextJob;
use crate::modules::support::modules::runtime::modules::protected_data::ProtectedDataReencryptJob;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.scheduled_job(RetentionJob::scheduled()).daily();
    // Walks the encrypted columns to the current key a batch at a time; with nothing on a previous key it does nothing.
    schedule.scheduled_job(ProtectedDataReencryptJob::scheduled()).daily();
    // Asks the OpenID Connect provider whether the people who signed in through it may still sign in; the sessions of a person it refuses end.
    schedule
        .scheduled_job(OidcSessionCheckJob::scheduled())
        .every_ten_minutes();
    // How old the newest database restore point is; fails loudly, through the error tracker, when it is too old or unknowable.
    schedule.scheduled_job(BackupCheckJob::scheduled()).every_five_minutes();
}

//! What other modules may use: the job context, the job trait, the one way to queue a job and the one way to schedule one.

pub use crate::modules::support::modules::runtime::modules::jobs::data::JobContext;
pub use crate::modules::support::modules::runtime::modules::jobs::role_jobs::{
    ContextJob, ScheduleContextJob, dispatch,
};

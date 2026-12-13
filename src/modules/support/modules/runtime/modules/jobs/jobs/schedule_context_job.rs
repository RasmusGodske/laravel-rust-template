use laravel::schedule::{Schedule, Task};

use super::context_job::ContextJob;

/// Schedules a job. Only for jobs that have a context, and the context of a scheduled job has no actor: the schedule is not a person.
pub trait ScheduleContextJob {
    fn scheduled_job<J: ContextJob>(&mut self, job: J) -> &mut Task;
}

impl ScheduleContextJob for Schedule {
    fn scheduled_job<J: ContextJob>(&mut self, job: J) -> &mut Task {
        assert!(
            job.context().actor().is_none(),
            "`{}` is scheduled with an actor: a scheduled job has none (JobContext::scheduled())",
            std::any::type_name::<J>()
        );
        self.job(job)
    }
}

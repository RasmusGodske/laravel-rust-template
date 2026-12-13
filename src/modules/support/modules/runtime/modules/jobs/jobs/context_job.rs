use laravel::queue::Job;

use crate::modules::support::modules::runtime::modules::jobs::data::JobContext;

/// A job that carries its context. Required: there is no way to queue or schedule a job without one.
pub trait ContextJob: Job {
    /// The project's actor type, as it appears in the context.
    type Actor;

    fn context(&self) -> &JobContext<Self::Actor>;
}

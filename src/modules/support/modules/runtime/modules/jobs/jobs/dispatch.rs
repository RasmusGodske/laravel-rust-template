use super::context_job::ContextJob;

/// Queues a job. Takes only types that implement `ContextJob`, so a job with no context does not compile. The log says who
/// started it, as "the schedule" or as an actor, never by name.
pub async fn dispatch<J: ContextJob>(job: J) -> laravel::Result<()> {
    crate::log_event!(
        info,
        "jobs.queued",
        job = std::any::type_name::<J>(),
        started_by = job.context().started_by(),
        "queueing a job"
    );
    laravel::queue::dispatch(job).await?;
    Ok(())
}

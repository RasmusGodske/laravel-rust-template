use super::context_job::ContextJob;

/// Queues a job. Takes only types that implement `ContextJob`, so a job with no context does not compile. The log says who
/// started it, as "the schedule" or as an actor, never by name.
pub async fn dispatch<J: ContextJob>(job: J) -> laravel::Result<()> {
    let job_name = std::any::type_name::<J>();
    let started_by = job.context().started_by();
    laravel::queue::dispatch(job).await?;
    // Written once the job is on the queue: a failure to queue returns its error and logs no "queued".
    crate::log_event!(info, "jobs.queued", job = job_name, started_by, "a job was queued");
    Ok(())
}

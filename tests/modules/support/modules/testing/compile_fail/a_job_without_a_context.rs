// A job that carries no context cannot be queued: `dispatch` takes only a `ContextJob`.
use laravel::queue::{Queueable, job};

#[derive(Queueable, serde::Serialize, serde::Deserialize)]
struct ContextlessJob;

#[job]
impl ContextlessJob {
    async fn handle(self) -> laravel::Result<()> {
        Ok(())
    }
}

async fn queue_it() -> laravel::Result<()> {
    app::modules::support::modules::runtime::modules::jobs::dispatch(ContextlessJob).await
}

fn main() {}

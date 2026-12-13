use laravel::http::{Next, Request, Response, middleware};

use crate::modules::support::modules::runtime::modules::app_version::data::AppVersion;

/// Puts the running version on the request's log context, so every log line of the request and of the jobs it queues
/// carries it, and on the response, so a client's error report can name the build.
#[middleware]
pub async fn add_app_version(request: Request, next: Next) -> Response {
    let current = AppVersion::current();
    laravel::context::add("app_version", current.version);
    next.run(request).await.with_header("x-app-version", current.version)
}

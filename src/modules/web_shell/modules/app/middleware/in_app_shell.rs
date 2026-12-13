use laravel::http::{Next, Request, Response, middleware};

use crate::modules::web_shell::{WebShellKind, WebShellKindService};

/// Says the routes it wraps are framed by the app shell. Attached once, to the app prefix of the web barrel.
#[middleware]
pub async fn in_app_shell(request: Request, next: Next) -> laravel::Result<Response> {
    WebShellKindService::tag(WebShellKind::App);
    Ok(next.run(request).await)
}

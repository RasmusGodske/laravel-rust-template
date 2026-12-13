use laravel::http::{Next, Request, Response, middleware};

use crate::modules::web_shell::{WebShellKind, WebShellKindService};

/// Says the routes it wraps are framed by the public shell. Attached once, to the public prefix of the web barrel.
#[middleware]
pub async fn in_public_shell(request: Request, next: Next) -> laravel::Result<Response> {
    WebShellKindService::tag(WebShellKind::Public);
    Ok(next.run(request).await)
}

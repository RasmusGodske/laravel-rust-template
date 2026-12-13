use laravel::http::{Next, Request, Response, middleware};

use crate::modules::web_shell::{WebShellKind, WebShellKindService};

/// Says the routes it wraps are framed by the admin shell. Attached once, to the admin prefix of the web barrel.
#[middleware]
pub async fn in_admin_shell(request: Request, next: Next) -> laravel::Result<Response> {
    WebShellKindService::tag(WebShellKind::Admin);
    Ok(next.run(request).await)
}

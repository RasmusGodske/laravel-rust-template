use laravel::http::{Next, Request, Response, middleware};

use crate::modules::web_shell::{WebShellKind, WebShellKindService};

/// Says the routes it wraps are framed by the mobile shell. Attached once, to the mobile prefix of the web barrel.
#[middleware]
pub async fn in_mobile_shell(request: Request, next: Next) -> laravel::Result<Response> {
    WebShellKindService::tag(WebShellKind::Mobile);
    Ok(next.run(request).await)
}

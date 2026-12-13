use laravel::http::{Next, Request, Response, middleware};

/// The policy for a page of this app: its own scripts, styles and images, and nothing framing it.
/// While developing, Vite's server (hot reload) is allowed too.
fn content_security_policy(local: bool) -> String {
    // Vite's dev server adds an inline script and talks over a websocket: allowed while developing, never in production.
    let inline = if local { " 'unsafe-inline'" } else { "" };
    let vite = if local {
        " http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*"
    } else {
        ""
    };
    format!(
        "default-src 'self'; script-src 'self'{inline}{vite}; style-src 'self' 'unsafe-inline'{vite}; img-src 'self' data:; font-src 'self' data:; \
         connect-src 'self'{vite}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
    )
}

#[middleware]
pub async fn add_security_headers(request: Request, next: Next) -> Response {
    let response = next.run(request).await;
    let config = laravel::config();
    let local = config.app.env.is_local();
    let mut response = response
        .with_header("content-security-policy", content_security_policy(local))
        .with_header("referrer-policy", "strict-origin-when-cross-origin")
        .with_header("permissions-policy", "camera=(), microphone=(), geolocation=()");
    // HSTS only means something over https: whenever the app is served on an https address.
    if config.app.url.starts_with("https://") {
        response = response.with_header("strict-transport-security", "max-age=63072000; includeSubDomains");
    }
    response
}

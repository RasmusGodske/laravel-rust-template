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

/// The headers every response carries. A response that sets a policy of its own keeps it: a route that serves a file (a picture, a download, a page someone
/// else wrote) sets the strictest policy for it (`sandbox; default-src 'none'`), and that must not become the policy of a page of the app.
fn with_security_headers(response: Response, local: bool, https: bool) -> Response {
    let mut response = if response.headers().contains_key("content-security-policy") {
        response
    } else {
        response.with_header("content-security-policy", content_security_policy(local))
    };
    response = response
        .with_header("referrer-policy", "strict-origin-when-cross-origin")
        .with_header("permissions-policy", "camera=(), microphone=(), geolocation=()");
    // HSTS only means something over https: whenever the app is served on an https address.
    if https {
        response = response.with_header("strict-transport-security", "max-age=63072000; includeSubDomains");
    }
    response
}

#[middleware]
pub async fn add_security_headers(request: Request, next: Next) -> Response {
    let response = next.run(request).await;
    let config = laravel::config();
    with_security_headers(
        response,
        config.app.env.is_local(),
        config.app.url.starts_with("https://"),
    )
}

#[cfg(test)]
mod tests {
    use super::with_security_headers;
    use laravel::http::Response;

    fn policy_of(response: &Response) -> String {
        response
            .headers()
            .get("content-security-policy")
            .and_then(|value| value.to_str().ok())
            .unwrap_or_default()
            .to_owned()
    }

    #[test]
    fn a_page_gets_the_policy_of_the_app() {
        let page = with_security_headers(Response::new("a page"), false, true);
        assert!(
            policy_of(&page).contains("frame-ancestors 'none'"),
            "{}",
            policy_of(&page)
        );
        assert!(page.headers().contains_key("strict-transport-security"));
    }

    #[test]
    fn a_response_that_sets_its_own_policy_keeps_it_and_still_gets_the_other_headers() {
        let file = Response::new("<svg/>").with_header("content-security-policy", "sandbox; default-src 'none'");
        let file = with_security_headers(file, false, false);
        assert_eq!(policy_of(&file), "sandbox; default-src 'none'");
        assert!(file.headers().contains_key("referrer-policy"));
        assert!(file.headers().contains_key("permissions-policy"));
    }
}

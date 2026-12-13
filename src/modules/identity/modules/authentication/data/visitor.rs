use laravel::axum::body::Body;
use laravel::axum::extract::FromRequestParts;
use laravel::axum::http::{header, request::Parts};
use laravel::prelude::*;

/// Where a request came from, for the session row and the sign-in log. Both are blanked after the retention period.
#[derive(Clone, Debug, Default)]
pub struct Visitor {
    pub ip: Option<String>,
    pub user_agent: Option<String>,
}

impl<S: Send + Sync> FromRequestParts<S> for Visitor {
    type Rejection = std::convert::Infallible;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let request = Request::from_http(laravel::axum::http::Request::from_parts(parts.clone(), Body::empty()));
        let user_agent = request
            .header(header::USER_AGENT)
            .map(|value| value.chars().take(255).collect::<String>());
        Ok(Self {
            ip: Some(request.ip().to_string()),
            user_agent,
        })
    }
}

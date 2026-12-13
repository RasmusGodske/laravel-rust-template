use laravel::axum::extract::FromRequestParts;
use laravel::axum::http::request::Parts;

use crate::modules::identity::modules::actor::Actor;

/// Hands a handler the actor its route's junction resolved. A handler declares `Actor` and receives it already resolved; it
/// never reads the session, a header or a token. A route whose junction resolved none and still asks for an actor is a
/// wiring mistake (the route test fails on it), and answers `500`, not `401`: nobody is to blame but the route.
impl<S: Send + Sync> FromRequestParts<S> for Actor {
    type Rejection = laravel::Error;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        parts
            .extensions
            .get::<Actor>()
            .copied()
            .ok_or_else(|| laravel::abort(500))
    }
}

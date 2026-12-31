use laravel::http::{Next, Request, Response, middleware};
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::{
    mobile_sign_in_page, sign_in_page,
};
use crate::modules::identity::modules::authentication::services::{
    CONTEXT_KEY, SessionActorResolutionService, SignInIntendedService,
};

/// The junction of the signed-in web areas: resolves the actor from the session, once, and hands it to everything below. A
/// request with no live session goes to the sign-in page (browsers) or gets a 401 (everything else).
#[middleware]
pub async fn require_signed_in(request: Request, next: Next) -> laravel::Result<Response> {
    signed_in_or_redirect(request, next, true, || Redirect::route(sign_in_page, ())).await
}

/// The same for the phone's signed-in area: a browser goes to the phone's sign-in page.
#[middleware]
pub async fn require_signed_in_on_mobile(request: Request, next: Next) -> laravel::Result<Response> {
    signed_in_or_redirect(request, next, false, || Redirect::route(mobile_sign_in_page, ())).await
}

async fn signed_in_or_redirect(
    mut request: Request,
    next: Next,
    remember_the_requested_page: bool,
    sign_in: impl FnOnce() -> Redirect,
) -> laravel::Result<Response> {
    let session = request.session().ok().cloned();
    let Some(actor) = SessionActorResolutionService::resolve(session.as_ref()).await? else {
        if request.wants_json() {
            laravel::abort!(401);
        }
        // A page asked for with a link (an authorization page an app opened, a bookmark) is where signing in goes on to, not the front door.
        if remember_the_requested_page
            && request.method() == laravel::http::Method::GET
            && let (Some(session), Some(path_and_query)) = (session.as_ref(), request.uri().path_and_query())
        {
            SignInIntendedService::remember(session, path_and_query.as_str());
        }
        return Ok(sign_in().into_response());
    };
    // Every log line and job this request causes carries who acted, as an id: never a name or an email.
    if let Some(id) = actor.user_id() {
        laravel::context::add("actor_id", id.to_string());
    }
    remember(&mut request, actor);
    Ok(next.run(request).await)
}

/// What every junction that resolves an actor does with it: the request carries it to the extractor, the context to the shells.
pub(in crate::modules::identity::modules::authentication) fn remember(request: &mut Request, actor: Actor) {
    request.extensions_mut().insert(actor);
    laravel::context::add(CONTEXT_KEY, actor);
}

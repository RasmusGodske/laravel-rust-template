use laravel::http::{Next, Request, Response, middleware};

use super::require_signed_in_file::remember;
use crate::modules::identity::modules::authentication::services::BearerActorResolutionService;

/// The junction of the token ways in (the MCP server): resolves the actor from the bearer token, once, and refuses a request
/// with none, with a 401 the client can act on.
#[middleware]
pub async fn resolve_bearer_actor(mut request: Request, next: Next) -> laravel::Result<Response> {
    let Some(actor) = BearerActorResolutionService::resolve(request.bearer_token()).await? else {
        laravel::abort!(401);
    };
    if let Some(id) = actor.user_id() {
        laravel::context::add("actor_id", id.to_string());
    }
    remember(&mut request, actor);
    Ok(next.run(request).await)
}

use laravel::http::{Next, Request, Response, middleware};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::on_behalf::UserQueryOnBehalfService;

/// The admin check, on top of the signed-in stack: a normal user is refused.
#[middleware]
pub async fn require_admin(actor: Actor, request: Request, next: Next) -> laravel::Result<Response> {
    if !UserQueryOnBehalfService::new(&actor)
        .manage_actors_check()
        .await
        .is_allowed()
    {
        laravel::abort!(403);
    }
    Ok(next.run(request).await)
}

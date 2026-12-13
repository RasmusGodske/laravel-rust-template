use super::API_TOKEN_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;

/// Admins may see entries about tokens; an owner sees them through their own security page.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: API_TOKEN_SUBJECT, can_see }
}

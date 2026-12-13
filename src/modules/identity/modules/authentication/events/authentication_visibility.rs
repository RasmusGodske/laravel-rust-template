use super::AUTHENTICATION_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;

/// Entries about authentication are visible to whoever may manage actors.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: AUTHENTICATION_SUBJECT, can_see }
}

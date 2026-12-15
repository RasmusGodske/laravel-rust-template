use super::FACTOR_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;

/// Entries about factors are visible to whoever may manage actors.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: FACTOR_SUBJECT, can_see }
}

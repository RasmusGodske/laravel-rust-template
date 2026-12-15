use super::DEVICE_KEY_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;

/// Admins may see entries about phones; an owner sees them on their own phones page.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: DEVICE_KEY_SUBJECT, can_see }
}

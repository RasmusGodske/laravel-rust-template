use super::USER_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::UserAuthorizationService;

/// An actor may see entries about a user when it is that user, or manages actors; the authorization service decides.
fn can_see<'a>(actor: &'a Actor, id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        UserAuthorizationService::may_see_this_user_activity(actor, id)
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: USER_SUBJECT, can_see }
}

use super::CAR_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::car::services::CarAuthorizationService;
use crate::modules::identity::modules::actor::Actor;

/// Entries about a car are visible to whoever may list cars; the policy decides.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move { CarAuthorizationService::may_list_any_car(actor).is_allowed() })
}

inventory::submit! {
    SubjectVisibility { type_key: CAR_SUBJECT, can_see }
}

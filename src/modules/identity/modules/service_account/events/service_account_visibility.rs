use super::SERVICE_ACCOUNT_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::services::ServiceAccountAuthorizationService;

/// Entries about a service account are visible to whoever may list them; the authorization service decides.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        ServiceAccountAuthorizationService::may_list_any_service_account(actor)
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: SERVICE_ACCOUNT_SUBJECT, can_see }
}

use super::OIDC_PROVIDER_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcAuthorizationService;

/// Entries about providers are visible to whoever may list them; the authorization service decides.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        OidcAuthorizationService::may_list_any_oidc_provider(actor)
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: OIDC_PROVIDER_SUBJECT, can_see }
}

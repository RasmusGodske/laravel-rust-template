use super::APP_SETTING_SUBJECT;
use crate::modules::activity::{SubjectVisibility, VisibilityFuture};
use crate::modules::app_setting::services::AppSettingAuthorizationService;
use crate::modules::identity::modules::actor::Actor;

/// Entries about settings are visible to whoever may see the settings; the authorization service decides.
fn can_see<'a>(actor: &'a Actor, _id: &'a str) -> VisibilityFuture<'a> {
    Box::pin(async move {
        AppSettingAuthorizationService::may_list_any_app_setting(actor)
            .await
            .is_allowed()
    })
}

inventory::submit! {
    SubjectVisibility { type_key: APP_SETTING_SUBJECT, can_see }
}

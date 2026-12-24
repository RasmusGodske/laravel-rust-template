//! The only place that decides who may see and change the settings: administrators, as the user module says.

use crate::modules::app_setting::data::AppSettingRefusalReason;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::app_setting) struct AppSettingAuthorizationService;

impl AppSettingAuthorizationService {
    pub(in crate::modules::app_setting) async fn may_list_any_app_setting(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_app_setting(actor).await
    }

    pub(in crate::modules::app_setting) async fn may_update_any_app_setting(actor: &Actor) -> ActionCheck {
        Self::may_manage_any_app_setting(actor).await
    }

    async fn may_manage_any_app_setting(actor: &Actor) -> ActionCheck {
        if UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(AppSettingRefusalReason::NotAdmin)
        }
    }
}

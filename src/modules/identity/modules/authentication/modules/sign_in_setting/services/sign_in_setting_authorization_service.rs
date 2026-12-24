//! The only place that decides who may see and change how people sign in: administrators, as the user module says.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::SignInSettingRefusalReason;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingAuthorizationService;

impl SignInSettingAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn may_list_any_sign_in_setting(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_sign_in_setting(actor).await
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn may_update_any_sign_in_setting(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_sign_in_setting(actor).await
    }

    async fn may_manage_any_sign_in_setting(actor: &Actor) -> ActionCheck {
        if UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(SignInSettingRefusalReason::NotAdmin)
        }
    }
}

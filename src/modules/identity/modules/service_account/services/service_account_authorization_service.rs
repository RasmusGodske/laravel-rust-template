//! The only place that decides who may do what with service accounts. Admins manage them, as the user module says. Whether
//! anyone is signed in is the route group's job, not this service's.
//!
//! The scope is in the name: `may_enable_any_service_account(actor)` asks about the person alone (a button),
//! `may_enable_this_service_account(actor, account)` about one account at call time. Every answer is an action check; the
//! reasons are `ServiceAccountRefusalReason`.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountRefusalReason;
use crate::modules::identity::modules::service_account::models::ServiceAccount;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::service_account) struct ServiceAccountAuthorizationService;

impl ServiceAccountAuthorizationService {
    pub(in crate::modules::identity::modules::service_account) async fn may_list_any_service_account(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_service_account(actor).await
    }

    pub(in crate::modules::identity::modules::service_account) async fn may_create_any_service_account(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_service_account(actor).await
    }

    pub(in crate::modules::identity::modules::service_account) async fn may_enable_any_service_account(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_service_account(actor).await
    }

    pub(in crate::modules::identity::modules::service_account) async fn may_enable_this_service_account(
        actor: &Actor,
        _account: &ServiceAccount,
    ) -> ActionCheck {
        Self::may_enable_any_service_account(actor).await
    }

    pub(in crate::modules::identity::modules::service_account) async fn may_disable_any_service_account(
        actor: &Actor,
    ) -> ActionCheck {
        Self::may_manage_any_service_account(actor).await
    }

    pub(in crate::modules::identity::modules::service_account) async fn may_disable_this_service_account(
        actor: &Actor,
        _account: &ServiceAccount,
    ) -> ActionCheck {
        Self::may_disable_any_service_account(actor).await
    }

    async fn may_manage_any_service_account(actor: &Actor) -> ActionCheck {
        if UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(ServiceAccountRefusalReason::NotAdmin)
        }
    }
}

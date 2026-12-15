//! The only place that decides who may manage factors: a person their own, an admin may reset anyone's.

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorRefusalReason;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::factor) struct FactorAuthorizationService;

impl FactorAuthorizationService {
    /// Only a person has factors of their own.
    pub(in crate::modules::identity::modules::authentication::modules::factor) fn may_manage_any_own_factor(
        actor: &Actor,
    ) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(FactorRefusalReason::PersonOnly)
        }
    }

    /// An admin may see and reset anyone's factors.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn may_reset_any_factor(
        actor: &Actor,
    ) -> ActionCheck {
        if UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(FactorRefusalReason::AdminOnly)
        }
    }

    /// Their own factor, or any for an admin.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn may_see_factors_of_this_user(
        actor: &Actor,
        user_id: Uuid,
    ) -> ActionCheck {
        if actor.user_id() == Some(user_id) {
            ActionCheck::allowed()
        } else {
            Self::may_reset_any_factor(actor).await
        }
    }
}

//! The only place that decides who may do what with a car (the rules about the person acting). A project replaces the bodies
//! with its own rules; nothing else decides access. Whether anyone is signed in is the route group's job, not this service's.
//!
//! The scope is in the name: `may_update_any_car(actor)` asks whether this person may update cars at all (a button, a tool
//! list), `may_update_this_car(actor, car)` asks about one car at call time. Create and list have only the "any" form.
//! Every answer is an action check; the reasons are `CarRefusalReason`. Rules about the car itself are `can_` functions of
//! the action's own service.

use crate::modules::car::data::CarRefusalReason;
use crate::modules::car::models::Car;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::car) struct CarAuthorizationService;

impl CarAuthorizationService {
    pub(in crate::modules::car) fn may_list_any_car(_actor: &Actor) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::car) fn may_view_this_car(_actor: &Actor, _car: &Car) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::car) fn may_create_any_car(_actor: &Actor) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::car) fn may_update_any_car(_actor: &Actor) -> ActionCheck {
        ActionCheck::allowed()
    }

    pub(in crate::modules::car) fn may_update_this_car(_actor: &Actor, _car: &Car) -> ActionCheck {
        ActionCheck::allowed()
    }

    /// Only an admin removes cars.
    pub(in crate::modules::car) async fn may_delete_any_car(actor: &Actor) -> ActionCheck {
        if UserQueryOnBehalfService::new(actor)
            .manage_actors_check()
            .await
            .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(CarRefusalReason::AdminOnly)
        }
    }

    pub(in crate::modules::car) async fn may_delete_this_car(actor: &Actor, _car: &Car) -> ActionCheck {
        Self::may_delete_any_car(actor).await
    }
}

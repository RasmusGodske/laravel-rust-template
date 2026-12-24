//! The only place that decides who may open the settings: whoever a registered answer says may (the module that knows who administers registers
//! it), and nobody when none is registered. Whether anyone is signed in is the route group's job, not this service's. Each card may still be left
//! out for an actor by the module that hands it over.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::settings::data::{SettingsAccessHook, SettingsRefusalReason};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::settings) struct SettingsAuthorizationService;

impl SettingsAuthorizationService {
    pub(in crate::modules::settings) async fn may_list_any_settings_card(actor: &Actor) -> ActionCheck {
        for hook in inventory::iter::<SettingsAccessHook> {
            if (hook.may_open)(actor).await {
                return ActionCheck::allowed();
            }
        }
        ActionCheck::refused(SettingsRefusalReason::NotAdmin)
    }
}

use crate::modules::identity::modules::actor::Actor;
use crate::modules::settings::data::{SettingsCard, SettingsError};
use crate::modules::settings::services::{SettingsAuthorizationService, SettingsCardQueryService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading the settings for an actor: it asks the authorization service, then the cards, and returns data.
pub struct SettingsQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> SettingsQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor open the settings at all?
    pub async fn list_any_check(&self) -> ActionCheck {
        SettingsAuthorizationService::may_list_any_settings_card(self.actor).await
    }

    /// The cards the modules hand over for this actor, in order.
    pub async fn cards(&self) -> Result<Vec<SettingsCard>, SettingsError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(SettingsError::Refused(refusal));
        }
        Ok(SettingsCardQueryService::all_for(self.actor).await)
    }
}

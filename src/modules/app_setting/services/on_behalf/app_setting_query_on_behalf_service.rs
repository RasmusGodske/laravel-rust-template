use crate::modules::app_setting::data::{AppSettingError, AppSettingRow};
use crate::modules::app_setting::services::{AppSettingAuthorizationService, AppSettingQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading settings for an actor, to show them: it asks the authorization service, then the query service, and returns data. A secret is never in it.
pub struct AppSettingQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> AppSettingQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor see the settings at all?
    pub async fn list_any_check(&self) -> ActionCheck {
        AppSettingAuthorizationService::may_list_any_app_setting(self.actor).await
    }

    /// The named settings as a page shows them.
    pub async fn rows(&self, names: &[&str]) -> Result<Vec<AppSettingRow>, AppSettingError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(AppSettingError::Refused(refusal));
        }
        AppSettingQueryService::rows(names).await
    }
}

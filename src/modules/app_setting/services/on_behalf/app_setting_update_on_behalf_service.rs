use crate::modules::app_setting::data::AppSettingError;
use crate::modules::app_setting::services::{
    AppSettingAuthorizationService, AppSettingQueryService, AppSettingUpdateService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Changing settings for an actor.
pub struct AppSettingUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> AppSettingUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor change settings at all?
    pub async fn update_any_check(&self) -> ActionCheck {
        AppSettingAuthorizationService::may_update_any_app_setting(self.actor).await
    }

    /// Saves each value given, after every one has kept its setting's rule (so a bad one saves nothing). A setting the deployment sets is never written,
    /// whatever was given; a secret given empty is left as it is; a value that is what is in force already is not written again.
    pub async fn save_many(&self, values: Vec<(&str, String)>) -> Result<(), AppSettingError> {
        if let Some(refusal) = self.update_any_check().await.refusal {
            return Err(AppSettingError::Refused(refusal));
        }
        let mut to_save = Vec::new();
        for (name, value) in values {
            let declaration = AppSettingQueryService::declared(name)?;
            let value = value.trim().to_owned();
            if AppSettingQueryService::is_set_by_deployment(name)? || (declaration.secret && value.is_empty()) {
                continue;
            }
            AppSettingUpdateService::check(declaration, &value)?;
            if !declaration.secret && AppSettingQueryService::read(name).await?.value == value {
                continue;
            }
            to_save.push((declaration, value));
        }
        for (declaration, value) in to_save {
            AppSettingUpdateService::save(self.actor, declaration, value).await?;
        }
        Ok(())
    }
}

use crate::modules::app_setting::AppSettingQueryOnBehalfService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingRow,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::{
    SignInSettingAuthorizationService, SignInSettingDeclarationService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reading the overview's settings for an actor: it asks the authorization service, then the settings' module, and returns data.
pub struct SignInSettingQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> SignInSettingQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor see the settings at all?
    pub async fn list_any_check(&self) -> ActionCheck {
        SignInSettingAuthorizationService::may_list_any_sign_in_setting(self.actor).await
    }

    pub async fn rows(&self) -> Result<Vec<SignInSettingRow>, SignInSettingError> {
        if let Some(refusal) = self.list_any_check().await.refusal {
            return Err(SignInSettingError::Refused(refusal));
        }
        let rows = AppSettingQueryOnBehalfService::new(self.actor)
            .rows(&[
                SignInSettingDeclarationService::METHODS,
                SignInSettingDeclarationService::SIGN_UP,
            ])
            .await
            .map_err(laravel::Error::from)?;
        Ok(rows
            .into_iter()
            .map(|row| SignInSettingRow {
                key: row.name.trim_start_matches("sign_in.").to_owned(),
                source: row.source,
                value: row.value,
                environment_name: row.environment_name,
            })
            .collect())
    }
}

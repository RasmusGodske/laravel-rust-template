use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingsInput,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::{
    SignInSettingAuthorizationService, SignInSettingDeclarationService, SignInSettingUpdateService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Changing the overview's settings for an actor.
pub struct SignInSettingUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> SignInSettingUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor change the settings at all?
    pub async fn update_any_check(&self) -> ActionCheck {
        SignInSettingAuthorizationService::may_update_any_sign_in_setting(self.actor).await
    }

    /// Saves what the page sent: the settings' module keeps the rules (a value that breaks one saves nothing; what the deployment sets is never written).
    pub async fn save(&self, input: SignInSettingsInput) -> Result<(), SignInSettingError> {
        if let Some(refusal) = self.update_any_check().await.refusal {
            return Err(SignInSettingError::Refused(refusal));
        }
        let mut values = Vec::new();
        if let Some(methods) = input.methods {
            values.push((SignInSettingDeclarationService::METHODS, methods));
        }
        if let Some(sign_up) = input.sign_up {
            values.push((SignInSettingDeclarationService::SIGN_UP, sign_up));
        }
        SignInSettingUpdateService::save(self.actor, values).await
    }
}

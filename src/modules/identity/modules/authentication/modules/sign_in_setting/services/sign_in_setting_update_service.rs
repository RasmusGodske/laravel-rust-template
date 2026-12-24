use crate::modules::app_setting::{AppSettingError, AppSettingUpdateOnBehalfService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingRefusalReason,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::{
    SignInSettingDeclarationService, SignInSettingQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// The one place the overview's settings are written (through the settings' module), with the rule that keeps somebody able to sign in.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingUpdateService;

impl SignInSettingUpdateService {
    /// May these methods be saved? Not with no method ticked while no method is on by its own rule (an active provider): nobody could sign in.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn can_save_methods(
        methods: &str,
    ) -> laravel::Result<ActionCheck> {
        let nobody = SignInSettingDeclarationService::methods_of(methods).is_empty()
            && SignInSettingQueryService::methods_on_by_their_own_rule()
                .await?
                .is_empty();
        Ok(if nobody {
            ActionCheck::refused(SignInSettingRefusalReason::NoWayIn)
        } else {
            ActionCheck::allowed()
        })
    }

    /// Saves the values (the settings' module keeps the rule of each: a value that breaks one saves nothing, and what the deployment sets is never written).
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn save(
        actor: &Actor,
        values: Vec<(&'static str, String)>,
    ) -> Result<(), SignInSettingError> {
        for (name, value) in &values {
            if *name == SignInSettingDeclarationService::METHODS
                && let Some(refusal) = Self::can_save_methods(value).await?.refusal
            {
                return Err(SignInSettingError::Invalid {
                    key: "methods",
                    message: refusal.message,
                });
            }
        }
        match AppSettingUpdateOnBehalfService::new(actor).save_many(values).await {
            Ok(()) => Ok(()),
            Err(AppSettingError::Invalid { name, text_key }) => Err(SignInSettingError::Invalid {
                key: if name == SignInSettingDeclarationService::METHODS {
                    "methods"
                } else {
                    "sign_up"
                },
                message: TranslationQueryService::text_now(text_key, &[]),
            }),
            Err(other) => Err(laravel::Error::from(other).into()),
        }
    }
}

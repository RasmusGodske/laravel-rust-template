use crate::modules::app_setting::{AppSettingError, AppSettingUpdateOnBehalfService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;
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
    /// May these methods be saved? Not when no way in would be on and work afterwards: the same rule that decides what the sign-in page shows says so.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn can_save_methods(
        methods: &str,
    ) -> laravel::Result<ActionCheck> {
        Ok(
            if SignInSettingQueryService::if_methods_were(methods)
                .await?
                .ways_that_work()
                == 0
            {
                ActionCheck::refused(SignInSettingRefusalReason::NoWayIn)
            } else {
                ActionCheck::allowed()
            },
        )
    }

    /// Why each method that would be on does not work, with its name: what a refusal says beside its reason.
    async fn reasons_why_after(methods: &str) -> laravel::Result<Vec<String>> {
        let after = SignInSettingQueryService::if_methods_were(methods).await?;
        Ok(SignInRegistryQueryService::all()
            .into_iter()
            .filter(|registration| after.method_enabled(registration.key))
            .filter_map(|registration| {
                after
                    .why_not_working(registration.key)
                    .map(|reason| format!("{}: {reason}", (registration.setting)().label))
            })
            .collect())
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
                let reasons = Self::reasons_why_after(value).await?;
                return Err(SignInSettingError::Invalid {
                    key: "methods",
                    message: std::iter::once(refusal.message)
                        .chain(reasons)
                        .collect::<Vec<_>>()
                        .join(" "),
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

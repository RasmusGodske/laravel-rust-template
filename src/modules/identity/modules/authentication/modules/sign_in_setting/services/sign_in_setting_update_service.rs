use crate::modules::app_setting::{AppSettingError, AppSettingUpdateOnBehalfService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch, SignInWorking,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingRefusalReason,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::SignInSettingDeclarationService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// The one place the overview's settings are written (through the settings' module), with the rule that keeps somebody able to sign in.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingUpdateService;

impl SignInSettingUpdateService {
    /// May these methods be saved? Not when no way in would be on and work afterwards: no ticked method that works, and none on by its own rule that works.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn can_save_methods(
        methods: &str,
    ) -> laravel::Result<ActionCheck> {
        Ok(if Self::ways_in_after(methods).await?.0 == 0 {
            ActionCheck::refused(SignInSettingRefusalReason::NoWayIn)
        } else {
            ActionCheck::allowed()
        })
    }

    /// How many ways in would be on and work if these methods were saved, and, for each that would be on but does not work, its name and why.
    async fn ways_in_after(methods: &str) -> laravel::Result<(usize, Vec<String>)> {
        let listed = SignInSettingDeclarationService::methods_of(methods);
        let mut ways = 0;
        let mut reasons = Vec::new();
        for registration in SignInRegistryQueryService::all() {
            let on = match registration.switch {
                SignInRegistrySwitch::Ticked => listed.iter().any(|key| key == registration.key),
                SignInRegistrySwitch::OwnRule(own_state) => own_state().await?,
            };
            if !on {
                continue;
            }
            match registration.works_now {
                Some(works_now) => match works_now().await? {
                    SignInWorking::Yes => ways += 1,
                    SignInWorking::No { reason } => {
                        reasons.push(format!("{}: {reason}", (registration.setting)().label))
                    }
                },
                None => ways += 1,
            }
        }
        Ok((ways, reasons))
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
                let (_, reasons) = Self::ways_in_after(value).await?;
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

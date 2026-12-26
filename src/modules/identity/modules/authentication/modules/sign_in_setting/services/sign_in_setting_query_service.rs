use std::sync::Once;

use crate::modules::app_setting::{AppSetting, AppSettingQueryService, AppSettingSource};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch, SignInWorking,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::SignInSettings;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::SignInSettingDeclarationService;

/// How people sign in, as it is now: the system's own read, with no actor. What the settings come from is the settings' module's business.
pub struct SignInSettingQueryService;

impl SignInSettingQueryService {
    pub async fn current() -> laravel::Result<SignInSettings> {
        let [methods, sign_up] = AppSettingQueryService::read_many([
            SignInSettingDeclarationService::METHODS,
            SignInSettingDeclarationService::SIGN_UP,
        ])
        .await
        .map_err(laravel::Error::from)?;
        let listed = SignInSettingDeclarationService::methods_of(&methods.value);
        let registered = SignInRegistryQueryService::all();
        let (known, unknown): (Vec<String>, Vec<String>) = listed
            .into_iter()
            .partition(|key| registered.iter().any(|registration| registration.key == key));
        Self::say_once_which_methods_are_ignored(&unknown, &methods);
        let mut not_working = Vec::new();
        for registration in &registered {
            if let Some(works_now) = registration.works_now
                && let SignInWorking::No { reason } = works_now().await?
            {
                not_working.push((registration.key.to_owned(), reason));
            }
        }
        Ok(SignInSettings {
            methods: known,
            not_working,
            methods_on_by_their_own_rule: Self::methods_on_by_their_own_rule().await?,
            sign_up_methods: SignInRegistryQueryService::all()
                .into_iter()
                .filter(|registration| registration.signs_up)
                .map(|registration| registration.key.to_owned())
                .collect(),
            sign_up: sign_up.value,
        })
    }

    /// A key the setting lists that no registered method has (the method's module was deleted) is ignored, never a crash; it is said once, with the name of the
    /// variable, or of the saved setting, that lists it.
    fn say_once_which_methods_are_ignored(unknown: &[String], setting: &AppSetting) {
        static SAID: Once = Once::new();
        if unknown.is_empty() {
            return;
        }
        SAID.call_once(|| {
            let variable = if setting.source == AppSettingSource::Deployment {
                SignInSettings::METHODS_VARIABLE
            } else {
                "sign_in.methods (saved in Settings)"
            };
            crate::log_event!(
                warn,
                "sign_in_setting.unknown_method_ignored",
                methods = %unknown.join(","),
                variable,
                "no method with that key is registered, so the key is ignored: remove it, or correct it if it is misspelt (a deleted method's module leaves its key behind)"
            );
        });
    }

    /// The keys of the methods that are not ticked and are on now, each by the rule its module registered.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn methods_on_by_their_own_rule()
    -> laravel::Result<Vec<String>> {
        let mut on = Vec::new();
        for registration in SignInRegistryQueryService::all() {
            if let SignInRegistrySwitch::OwnRule(own_state) = registration.switch
                && own_state().await?
            {
                on.push(registration.key.to_owned());
            }
        }
        Ok(on)
    }
}

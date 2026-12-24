use crate::modules::app_setting::AppSettingQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingMethodHook, SignInSettings,
};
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
        Ok(SignInSettings {
            methods: SignInSettingDeclarationService::methods_of(&methods.value),
            methods_on_by_their_own_rule: Self::methods_on_by_their_own_rule().await?,
            sign_up_methods: inventory::iter::<SignInSettingMethodHook>
                .into_iter()
                .filter(|hook| hook.accounts_by_sign_up_use_it)
                .map(|hook| (hook.method)().key)
                .collect(),
            sign_up: sign_up.value,
        })
    }

    /// The keys of the methods that are not ticked and are on now, each by the rule its module registered.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn methods_on_by_their_own_rule()
    -> laravel::Result<Vec<String>> {
        let mut on = Vec::new();
        for hook in inventory::iter::<SignInSettingMethodHook> {
            if let Some(own_state) = hook.own_state
                && own_state().await?
            {
                on.push((hook.method)().key);
            }
        }
        Ok(on)
    }
}

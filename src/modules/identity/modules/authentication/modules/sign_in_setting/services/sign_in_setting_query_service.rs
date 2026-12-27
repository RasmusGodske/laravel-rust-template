use crate::modules::app_setting::{AppSetting, AppSettingQueryService};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch, SignInWorking,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::SignInSettings;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::{
    SignInSettingDeclarationService, SignInSettingNoticeService,
};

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
        Self::resolve(&methods.value, sign_up.value, Some(&methods)).await
    }

    /// How people would sign in if the methods setting had this value: the same answer `current()` gives, for a value that is not saved yet, so a save is judged by
    /// the same rule that decides what is shown.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn if_methods_were(
        methods: &str,
    ) -> laravel::Result<SignInSettings> {
        Self::resolve(methods, "invite_only".to_owned(), None).await
    }

    async fn resolve(
        methods_value: &str,
        sign_up: String,
        setting: Option<&AppSetting>,
    ) -> laravel::Result<SignInSettings> {
        let listed = SignInSettingDeclarationService::methods_of(methods_value);
        let registered = SignInRegistryQueryService::all();
        let (known, unknown): (Vec<String>, Vec<String>) = listed
            .into_iter()
            .partition(|key| registered.iter().any(|registration| registration.key == key));
        if let Some(setting) = setting {
            SignInSettingNoticeService::say_once_which_methods_are_ignored(&unknown, setting);
        }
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
            sign_up,
        })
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

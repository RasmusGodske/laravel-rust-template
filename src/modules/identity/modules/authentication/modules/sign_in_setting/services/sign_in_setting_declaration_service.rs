use crate::modules::app_setting::AppSettingDeclaration;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch,
};

/// Declares the two settings the overview owns: which methods are on, and how people get an account.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingDeclarationService;

impl SignInSettingDeclarationService {
    /// The names the settings are read and saved under.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) const METHODS: &'static str =
        "sign_in.methods";
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) const SIGN_UP: &'static str =
        "sign_in.sign_up";

    /// What the value of the setting means as a list of methods: `none` is no ticked method (a deployment that lets people in by a method that is on by its
    /// own rule, such as an OpenID Connect provider, and by nothing else).
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) fn methods_of(
        value: &str,
    ) -> Vec<String> {
        value
            .split(',')
            .map(str::trim)
            .filter(|method| !method.is_empty() && *method != Self::NO_METHOD)
            .map(str::to_owned)
            .collect()
    }

    /// The word that says no method is ticked.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) const NO_METHOD: &'static str =
        "none";

    /// The value names methods the person ticks (ones a module registered that are not on by their own rule), or says `none` alone.
    fn check_methods(value: &str) -> Option<&'static str> {
        let parts: Vec<&str> = value
            .split(',')
            .map(str::trim)
            .filter(|part| !part.is_empty())
            .collect();
        let says_none = parts.contains(&Self::NO_METHOD);
        (parts.is_empty()
            || (says_none && parts.len() > 1)
            || Self::methods_of(value).iter().any(|method| {
                !SignInRegistryQueryService::all().into_iter().any(|registration| {
                    matches!(registration.switch, SignInRegistrySwitch::Ticked) && registration.key == method
                })
            }))
        .then_some("identity-authentication-sign-in-setting-invalid-methods")
    }

    /// What `sign_in.methods` is when nobody said: the ticked methods that register themselves as on from the start.
    fn methods_on_from_the_start() -> String {
        let keys: Vec<&str> = SignInRegistryQueryService::all()
            .into_iter()
            .filter(|registration| {
                registration.on_from_the_start && matches!(registration.switch, SignInRegistrySwitch::Ticked)
            })
            .map(|registration| registration.key)
            .collect();
        if keys.is_empty() {
            Self::NO_METHOD.to_owned()
        } else {
            keys.join(",")
        }
    }

    fn check_sign_up(value: &str) -> Option<&'static str> {
        (!["invite_only", "open", "both"].contains(&value))
            .then_some("identity-authentication-sign-in-setting-invalid-sign-up")
    }
}

inventory::submit! {
    AppSettingDeclaration {
        name: SignInSettingDeclarationService::METHODS,
        environment_name: "AUTH_METHODS",
        default_value: SignInSettingDeclarationService::methods_on_from_the_start,
        secret: false,
        check: SignInSettingDeclarationService::check_methods,
    }
}

inventory::submit! {
    AppSettingDeclaration {
        name: SignInSettingDeclarationService::SIGN_UP,
        environment_name: "AUTH_SIGN_UP",
        default_value: || "invite_only".to_owned(),
        secret: false,
        check: SignInSettingDeclarationService::check_sign_up,
    }
}

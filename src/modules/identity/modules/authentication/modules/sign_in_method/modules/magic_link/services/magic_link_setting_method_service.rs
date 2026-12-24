use crate::modules::identity::modules::authentication::modules::sign_in_setting::{
    SignInSettingMethod, SignInSettingMethodHook,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method with the overview of the sign-in settings, so the overview lists it and knows it by nothing but this registration.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkSettingMethodService;

impl MagicLinkSettingMethodService {
    fn method() -> SignInSettingMethod {
        SignInSettingMethod {
            key: "magic_link".to_owned(),
            label: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-magic-link-method-label",
                &[],
            ),
            page: None,
            ticked: true,
            on: false,
            description_when_on: None,
            description_when_off: None,
        }
    }
}

inventory::submit! {
    SignInSettingMethodHook { order: 20, method: MagicLinkSettingMethodService::method, own_state: None, accounts_by_sign_up_use_it: true }
}

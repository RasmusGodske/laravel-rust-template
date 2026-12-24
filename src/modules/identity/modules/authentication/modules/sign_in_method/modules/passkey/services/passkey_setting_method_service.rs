use crate::modules::identity::modules::authentication::modules::sign_in_setting::{
    SignInSettingMethod, SignInSettingMethodHook,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method with the overview of the sign-in settings, so the overview lists it and knows it by nothing but this registration.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) struct PasskeySettingMethodService;

impl PasskeySettingMethodService {
    fn method() -> SignInSettingMethod {
        SignInSettingMethod {
            key: "passkey".to_owned(),
            label: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-passkey-method-label",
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
    SignInSettingMethodHook { order: 30, method: PasskeySettingMethodService::method, own_state: None, accounts_by_sign_up_use_it: false }
}

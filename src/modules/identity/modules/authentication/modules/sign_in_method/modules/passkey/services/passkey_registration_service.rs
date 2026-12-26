use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInMethodRegistration, SignInRegistrySetting, SignInRegistrySwitch,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method once: the settings overview. A passkey is a factor, so what it holds for a user is erased with the factors.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) struct PasskeyRegistrationService;

impl PasskeyRegistrationService {
    fn setting() -> SignInRegistrySetting {
        SignInRegistrySetting {
            label: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-passkey-method-label",
                &[],
            ),
            description: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-passkey-method-description",
                &[],
            ),
            page: None,
            description_when_on: None,
            description_when_off: None,
        }
    }
}

inventory::submit! {
    SignInMethodRegistration::new("passkey", 30, SignInRegistrySwitch::Ticked, PasskeyRegistrationService::setting)
}

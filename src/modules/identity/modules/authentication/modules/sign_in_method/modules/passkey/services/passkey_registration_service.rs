use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInMethodRegistration, SignInRegistryFuture, SignInRegistryGroup, SignInRegistrySetting, SignInRegistrySwitch,
    SignInWorking,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method once: the settings overview, whether it works now, and its part of the sign-in page. A passkey is a factor, so what it holds for a
/// user is erased with the factors.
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

    /// A browser offers passkeys only on a secure address (https, or the machine's own): anywhere else the button would never work.
    fn works_now() -> SignInRegistryFuture<SignInWorking> {
        Box::pin(async move {
            let url = laravel::config().app.url.to_ascii_lowercase();
            let own_machine = ["http://localhost", "http://127.0.0.1", "http://[::1]"]
                .iter()
                .any(|prefix| url.starts_with(prefix));
            Ok(if url.starts_with("https://") || own_machine {
                SignInWorking::Yes
            } else {
                SignInWorking::No {
                    reason: TranslationQueryService::text_now(
                        "identity-authentication-sign-in-method-passkey-method-needs-https",
                        &[],
                    ),
                }
            })
        })
    }

    fn page_data() -> SignInRegistryFuture<Option<serde_json::Value>> {
        Box::pin(async move { Ok(Some(serde_json::json!({}))) })
    }
}

inventory::submit! {
    SignInMethodRegistration::new("passkey", 30, SignInRegistrySwitch::Ticked, PasskeyRegistrationService::setting)
        .on_from_the_start()
        .in_group(SignInRegistryGroup::OnePress)
        .filling_the_email_field()
        .with_works_now(PasskeyRegistrationService::works_now)
        .with_page(PasskeyRegistrationService::page_data)
}

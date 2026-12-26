use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::{
    PasswordSignInDeletionService, PasswordSignInQueryService, PasswordSignInUpdateService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInMethodRegistration, SignInRegistryFuture, SignInRegistryNewAccount, SignInRegistrySetting,
    SignInRegistrySwitch,
};
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method once: the settings overview, a new account's password, erasing a user, and the password as a credential of their own.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordRegistrationService;

impl PasswordRegistrationService {
    /// What the sign-up page tells a person; the server's forms keep the same number (`min_length` of the sign-up and reset inputs), which a test ties together.
    const MINIMUM_PASSWORD_LENGTH: usize = 10;

    fn setting() -> SignInRegistrySetting {
        SignInRegistrySetting {
            label: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-password-method-label",
                &[],
            ),
            description: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-password-method-description",
                &[],
            ),
            page: None,
            description_when_on: None,
            description_when_off: None,
        }
    }

    fn set_up_new_account(account: SignInRegistryNewAccount) -> SignInRegistryFuture<()> {
        Box::pin(async move {
            if let Some(password) = account.fields.get("password") {
                PasswordSignInUpdateService::set(account.user_id, password).await?;
            }
            Ok(())
        })
    }

    /// The password part of the page: the form, and "Forgot password?" only where the reset mail really arrives.
    fn page_data() -> SignInRegistryFuture<Option<serde_json::Value>> {
        Box::pin(async move {
            Ok(Some(
                serde_json::json!({ "forgot_password": OutboundMailService::delivery().arrives() }),
            ))
        })
    }

    /// The password's part of the sign-up page: the field, and how long it must be.
    fn sign_up_page_data() -> SignInRegistryFuture<Option<serde_json::Value>> {
        Box::pin(async move { Ok(Some(serde_json::json!({ "min_length": Self::MINIMUM_PASSWORD_LENGTH }))) })
    }

    fn forget(user_id: Uuid) -> SignInRegistryFuture<()> {
        Box::pin(async move { PasswordSignInDeletionService::forget(user_id).await })
    }

    fn has_own_credential(user_id: Uuid) -> SignInRegistryFuture<bool> {
        Box::pin(async move { PasswordSignInQueryService::has_password(user_id).await })
    }
}

inventory::submit! {
    SignInMethodRegistration::new("password", 10, SignInRegistrySwitch::Ticked, PasswordRegistrationService::setting)
        .on_from_the_start()
        .signing_up()
        .taking_the_sign_up_secret()
        .on_the_phone()
        .with_sign_up_page(PasswordRegistrationService::sign_up_page_data)
        .with_page(PasswordRegistrationService::page_data)
        .with_set_up_new_account(PasswordRegistrationService::set_up_new_account)
        .with_forget(PasswordRegistrationService::forget)
        .with_has_own_credential(PasswordRegistrationService::has_own_credential)
}

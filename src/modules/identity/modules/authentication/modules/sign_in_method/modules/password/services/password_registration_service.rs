use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::{
    PasswordSignInDeletionService, PasswordSignInQueryService, PasswordSignInUpdateService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInMethodRegistration, SignInRegistryFuture, SignInRegistryNewAccount, SignInRegistrySetting,
    SignInRegistrySwitch,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method once: the settings overview, a new account's password, erasing a user, and the password as a credential of their own.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordRegistrationService;

impl PasswordRegistrationService {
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
        .with_set_up_new_account(PasswordRegistrationService::set_up_new_account)
        .with_forget(PasswordRegistrationService::forget)
        .with_has_own_credential(PasswordRegistrationService::has_own_credential)
}

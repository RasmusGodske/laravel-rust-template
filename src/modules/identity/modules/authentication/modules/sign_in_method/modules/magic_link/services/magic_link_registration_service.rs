use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::{
    MagicLinkSignInCreationService, MagicLinkSignInDeletionService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInMethodRegistration, SignInRegistryFuture, SignInRegistryNewAccount, SignInRegistrySetting,
    SignInRegistrySwitch, SignInWorking,
};
use crate::modules::support::modules::runtime::modules::outbound_mail::{MailDelivery, OutboundMailService};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Registers this method once: the settings overview, whether it works now, its part of the sign-in page, enrolling a new account, and erasing a user.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkRegistrationService;

impl MagicLinkRegistrationService {
    fn setting() -> SignInRegistrySetting {
        SignInRegistrySetting {
            label: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-magic-link-method-label",
                &[],
            ),
            description: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-magic-link-method-description",
                &[],
            ),
            page: None,
            description_when_on: None,
            description_when_off: None,
        }
    }

    /// A link that is mailed to no one is no way in: the method works where mail is really sent, or kept in the development inbox.
    fn works_now() -> SignInRegistryFuture<SignInWorking> {
        Box::pin(async move {
            Ok(match OutboundMailService::delivery() {
                MailDelivery::NotSent { because } => SignInWorking::No {
                    reason: TranslationQueryService::text_now(
                        "identity-authentication-sign-in-method-magic-link-method-needs-mail",
                        &[("because", because.into())],
                    ),
                },
                _ => SignInWorking::Yes,
            })
        })
    }

    fn page_data() -> SignInRegistryFuture<Option<serde_json::Value>> {
        Box::pin(async move { Ok(Some(serde_json::json!({}))) })
    }

    fn set_up_new_account(account: SignInRegistryNewAccount) -> SignInRegistryFuture<()> {
        Box::pin(async move { MagicLinkSignInCreationService::enroll(account.user_id).await })
    }

    fn forget(user_id: Uuid) -> SignInRegistryFuture<()> {
        Box::pin(async move { MagicLinkSignInDeletionService::forget(user_id).await })
    }
}

inventory::submit! {
    SignInMethodRegistration::new("magic_link", 20, SignInRegistrySwitch::Ticked, MagicLinkRegistrationService::setting)
        .on_from_the_start()
        .signing_up()
        .with_works_now(MagicLinkRegistrationService::works_now)
        .with_page(MagicLinkRegistrationService::page_data)
        .with_set_up_new_account(MagicLinkRegistrationService::set_up_new_account)
        .with_forget(MagicLinkRegistrationService::forget)
}

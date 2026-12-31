use laravel::str::Uuid;

use crate::modules::app_setting::AppSettingQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::{
    fake_choose, index, link, redirect,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcFakeProviderService, OidcGoStraightDeclarationService, OidcProviderQueryService, OidcSignInDeletionService,
    OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInMethodRegistration, SignInNextStep, SignInRegistryAccountLink, SignInRegistryFuture, SignInRegistryGroup,
    SignInRegistryPage, SignInRegistrySetting, SignInRegistrySwitch,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Registers this method once: the settings overview with its own page (the providers), a button for each provider, going straight to the one provider
/// there is, and erasing a user. It is not ticked: it is on when a provider is active.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRegistrationService;

impl OidcRegistrationService {
    fn setting() -> SignInRegistrySetting {
        SignInRegistrySetting {
            label: TranslationQueryService::text_now("identity-authentication-sign-in-method-oidc-method-label", &[]),
            description: TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-method-description",
                &[],
            ),
            description_when_on: Some(TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-method-on-description",
                &[],
            )),
            description_when_off: Some(TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-method-off-description",
                &[],
            )),
            page: RoutePathQueryService::of(index, ())
                .ok()
                .map(|href| SignInRegistryPage {
                    label: TranslationQueryService::text_now(
                        "identity-authentication-sign-in-method-oidc-providers-title",
                        &[],
                    ),
                    href,
                }),
        }
    }

    /// On when at least one provider is active (switched on, and complete).
    fn state() -> SignInRegistryFuture<bool> {
        Box::pin(async move {
            Ok(!OidcProviderQueryService::active().await?.is_empty() || OidcFakeProviderService::is_set_up())
        })
    }

    /// The providers' buttons, when there are any.
    fn page_data() -> SignInRegistryFuture<Option<serde_json::Value>> {
        Box::pin(async move {
            let buttons: Vec<serde_json::Value> = OidcProviderQueryService::buttons()
                .await?
                .into_iter()
                .map(|button| serde_json::json!({ "label": button.label, "href": button.href }))
                .collect();
            Ok((!buttons.is_empty()).then(|| serde_json::json!({ "buttons": buttons })))
        })
    }

    /// Straight to the provider only when OpenID Connect is the only way in, there is exactly one provider, and the setting says so.
    fn go_straight() -> SignInRegistryFuture<Option<String>> {
        Box::pin(async move {
            if !SignInSettingQueryService::current().await?.is_the_only_way_in("oidc")
                || !AppSettingQueryService::read(OidcGoStraightDeclarationService::NAME)
                    .await
                    .map_err(laravel::Error::from)?
                    .is_on()
            {
                return Ok(None);
            }
            let mut buttons = OidcProviderQueryService::provider_buttons().await?;
            Ok(if buttons.len() == 1 {
                buttons.pop().map(|button| button.href)
            } else {
                None
            })
        })
    }

    /// Whether any provider in use (or the development provider) owns an email domain: only then can an address decide anything.
    fn owns_a_domain() -> SignInRegistryFuture<bool> {
        Box::pin(async move {
            Ok(OidcProviderQueryService::active()
                .await?
                .iter()
                .any(|provider| !provider.email_domains.is_empty())
                || OidcFakeProviderService::owns_any_domain())
        })
    }

    /// An address on a domain a provider owns goes straight to that provider. It depends on the domain and the providers' settings only, never on whether the
    /// address has an account here.
    fn next_step(email: &str) -> SignInRegistryFuture<Option<SignInNextStep>> {
        let email = email.trim().to_lowercase();
        let domain = email.rsplit_once('@').map(|(_, domain)| domain.trim().to_lowercase());
        Box::pin(async move {
            let Some(domain) = domain else {
                return Ok(None);
            };
            Ok(match OidcProviderQueryService::owner_of_domain(&domain).await? {
                Some(provider) => Some(SignInNextStep::Redirect(RoutePathQueryService::of(
                    redirect,
                    provider.key,
                )?)),
                None if OidcFakeProviderService::owns_domain(&domain) => {
                    // The stand-in for the provider's own screen starts with the address the person typed (a real provider would take it as a login hint).
                    let path = RoutePathQueryService::of(fake_choose, ())?;
                    Some(SignInNextStep::Redirect(format!(
                        "{path}?email={}",
                        Self::encoded(&email)
                    )))
                }
                None => None,
            })
        })
    }

    /// A query value: everything but letters, digits and a few marks as `%` and two hex digits.
    fn encoded(text: &str) -> String {
        text.bytes()
            .map(|byte| match byte {
                b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'-' | b'.' | b'_' => char::from(byte).to_string(),
                other => format!("%{other:02X}"),
            })
            .collect()
    }

    /// What the person can connect to their account here: each provider in use, and whether it is connected. Where "Connect" goes is a `POST` of the signed-in area.
    fn account_links(user_id: Uuid) -> SignInRegistryFuture<Vec<SignInRegistryAccountLink>> {
        Box::pin(async move {
            let connected_provider_keys = OidcSignInQueryService::linked_provider_keys(user_id).await?;
            let mut links = Vec::new();
            for provider in OidcProviderQueryService::active().await? {
                links.push(SignInRegistryAccountLink {
                    linked: connected_provider_keys.contains(&provider.key),
                    path: RoutePathQueryService::of(link, provider.key.clone())?,
                    key: provider.key,
                    label: provider.label,
                });
            }
            Ok(links)
        })
    }

    fn forget(user_id: Uuid) -> SignInRegistryFuture<()> {
        Box::pin(async move { OidcSignInDeletionService::forget(user_id).await })
    }
}

inventory::submit! {
    SignInMethodRegistration::new("oidc", 25, SignInRegistrySwitch::OwnRule(OidcRegistrationService::state), OidcRegistrationService::setting)
        .in_group(SignInRegistryGroup::OnePress)
        .with_page(OidcRegistrationService::page_data)
        .with_go_straight(OidcRegistrationService::go_straight)
        .with_next_step(OidcRegistrationService::next_step, OidcRegistrationService::owns_a_domain)
        .with_forget(OidcRegistrationService::forget)
        .with_account_links(OidcRegistrationService::account_links)
}

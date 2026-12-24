use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::index;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcProviderQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::{
    SignInSettingMethod, SignInSettingMethodHook, SignInSettingMethodPage, SignInSettingStateFuture,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Registers this method with the overview of the sign-in settings, with its own page (the providers), so the overview lists it, links to the page and knows
/// it by nothing but this registration. It is not ticked: it is on when a provider is active.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSettingMethodService;

impl OidcSettingMethodService {
    fn method() -> SignInSettingMethod {
        SignInSettingMethod {
            key: "oidc".to_owned(),
            label: TranslationQueryService::text_now("identity-authentication-sign-in-method-oidc-method-label", &[]),
            ticked: false,
            on: false,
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
                .map(|href| SignInSettingMethodPage {
                    label: TranslationQueryService::text_now(
                        "identity-authentication-sign-in-method-oidc-providers-title",
                        &[],
                    ),
                    href,
                }),
        }
    }
}

impl OidcSettingMethodService {
    /// OpenID Connect is not ticked: it is on when at least one provider is active (switched on, and complete).
    fn state() -> SignInSettingStateFuture {
        Box::pin(async move { Ok(!OidcProviderQueryService::active().await?.is_empty()) })
    }
}

inventory::submit! {
    SignInSettingMethodHook { order: 40, method: OidcSettingMethodService::method, own_state: Some(OidcSettingMethodService::state), accounts_by_sign_up_use_it: false }
}

use super::super::modules::oidc::OidcFakeProviderService;
use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::RegistrationCreationService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodSignInViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-in page: only the methods that are switched on.
pub struct SignInMethodSignInDataView;

impl SignInMethodSignInDataView {
    pub fn view() -> SignInMethodSignInViewData {
        let settings = laravel::config();
        let config = settings.section::<AuthenticationConfig>();
        SignInMethodSignInViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-method-sign-in-data-view-sign-in",
                &[],
            ))],
            password: config.method_enabled("password"),
            magic_link: config.method_enabled("magic_link"),
            passkey: config.method_enabled("passkey"),
            oidc_providers: if config.method_enabled("oidc") {
                Self::providers_offered(&config.oidc_providers())
            } else {
                Vec::new()
            },
            sign_up_check: RegistrationCreationService::can_sign_up(),
        }
    }

    /// The configured providers, plus the fake one wherever the app is not in production.
    fn providers_offered(configured: &[String]) -> Vec<String> {
        let mut offered = configured.to_vec();
        if OidcFakeProviderService::available() && !offered.iter().any(|name| name == "dev") {
            offered.push("dev".to_owned());
        }
        offered
    }
}

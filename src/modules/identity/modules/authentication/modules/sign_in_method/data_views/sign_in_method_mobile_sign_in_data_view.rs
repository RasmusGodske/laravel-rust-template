use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodMobileSignInViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The phone's sign-in page: the password form, when the password method is switched on.
pub struct SignInMethodMobileSignInDataView;

impl SignInMethodMobileSignInDataView {
    pub fn view() -> SignInMethodMobileSignInViewData {
        let settings = laravel::config();
        SignInMethodMobileSignInViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-method-mobile-sign-in-data-view-sign-in",
                &[],
            ))],
            password: settings.section::<AuthenticationConfig>().method_enabled("password"),
        }
    }
}

use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodPlace;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::SignInMethodWayQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodMobileSignInViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The phone's sign-in page: the password form, when the password method is switched on.
pub struct SignInMethodMobileSignInDataView;

impl SignInMethodMobileSignInDataView {
    pub async fn view() -> laravel::Result<SignInMethodMobileSignInViewData> {
        Ok(SignInMethodMobileSignInViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-mobile-sign-in-sign-in",
                &[],
            ))],
            ways: SignInMethodWayQueryService::of(SignInMethodPlace::Phone).await?,
        })
    }
}

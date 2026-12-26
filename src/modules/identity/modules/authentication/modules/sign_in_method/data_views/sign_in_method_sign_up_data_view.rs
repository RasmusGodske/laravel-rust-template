use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodPlace;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::RegistrationCreationService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::SignInMethodWayQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodSignUpViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-up page, which exists only where sign-up is open.
pub struct SignInMethodSignUpDataView;

impl SignInMethodSignUpDataView {
    pub async fn view() -> Result<SignInMethodSignUpViewData, SignInMethodError> {
        if !RegistrationCreationService::can_sign_up().await?.is_allowed() {
            return Err(SignInMethodError::NotFound);
        }
        Ok(SignInMethodSignUpViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-method-sign-up-data-view-sign-up",
                &[],
            ))],
            ways: SignInMethodWayQueryService::of(SignInMethodPlace::SignUp).await?,
        })
    }
}

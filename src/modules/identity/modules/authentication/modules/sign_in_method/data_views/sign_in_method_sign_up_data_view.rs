use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::RegistrationCreationService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodSignUpViewData;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-up page, which exists only where sign-up is open.
pub struct SignInMethodSignUpDataView;

impl SignInMethodSignUpDataView {
    pub fn view() -> Result<SignInMethodSignUpViewData, SignInMethodError> {
        let settings = laravel::config();
        let config = settings.section::<AuthenticationConfig>();
        if !RegistrationCreationService::can_sign_up().is_allowed() {
            return Err(SignInMethodError::NotFound);
        }
        Ok(SignInMethodSignUpViewData {
            breadcrumbs: vec![Breadcrumb::current("Sign up")],
            password: config.method_enabled("password"),
        })
    }
}

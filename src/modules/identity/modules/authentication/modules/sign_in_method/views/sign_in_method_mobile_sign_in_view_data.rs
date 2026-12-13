use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The phone's sign-in page.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/MobileSignIn")]
pub struct SignInMethodMobileSignInViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub password: bool,
}

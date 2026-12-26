use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryWay;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The phone's sign-in page: the ways that are on, work, and have a part on the phone, each as its method gave it.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/MobileSignIn")]
pub struct SignInMethodMobileSignInViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub ways: Vec<SignInRegistryWay>,
}

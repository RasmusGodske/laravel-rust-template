use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryWay;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-up page: the name and the email, and each way that has a part here (a password), each as its method gave it.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/SignUp")]
pub struct SignInMethodSignUpViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub ways: Vec<SignInRegistryWay>,
}

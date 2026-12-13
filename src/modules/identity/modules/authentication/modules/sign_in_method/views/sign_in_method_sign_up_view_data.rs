use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/authentication/sign_in_method/SignUp")]
pub struct SignInMethodSignUpViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub password: bool,
}

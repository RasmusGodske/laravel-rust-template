use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page with the form that sets a new password from a link.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/password/ResetPassword")]
pub struct PasswordResetViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub token: String,
    pub usable: bool,
}

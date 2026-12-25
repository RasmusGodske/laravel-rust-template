use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodButton;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-in page: only the methods that are switched on.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/SignIn")]
pub struct SignInMethodSignInViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub password: bool,
    pub magic_link: bool,
    pub passkey: bool,
    /// The buttons that methods add (one per OpenID Connect provider, say), each with where it leads.
    pub method_buttons: Vec<SignInMethodButton>,
    /// Whether the project lets anyone create their own account (any).
    pub sign_up_check: ActionCheck,
}

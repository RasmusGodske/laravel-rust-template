use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryWay;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-in page: the ways that are on and work, each with its key, its group and its own data. The page places them by group and names no method.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/SignIn")]
pub struct SignInMethodSignInViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub ways: Vec<SignInRegistryWay>,
    /// Whether the address is asked first: some way that is on answers by address (a provider with email domains). Otherwise the email and the ways that take it
    /// stand on one page.
    pub email_first: bool,
    /// Step two of an email-first page: the address the person typed. None on step one, and where the address is not asked first.
    pub email: Option<String>,
    /// An address the person arrived with (an invitation link), to fill in on step one.
    pub email_hint: String,
    /// Said plainly when no way to sign in is on and works, instead of an empty page: it names no variable and no setting (the log and Settings do).
    pub nothing_works_message: Option<String>,
    /// Whether the project lets anyone create their own account (any).
    pub sign_up_check: ActionCheck,
}

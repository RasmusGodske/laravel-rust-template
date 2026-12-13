use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page that asks to confirm before a link is used.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/magic_link/MagicLink")]
pub struct MagicLinkConfirmViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub token: String,
    pub usable: bool,
}

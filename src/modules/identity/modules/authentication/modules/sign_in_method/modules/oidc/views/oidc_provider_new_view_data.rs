use laravel_rust_wayfinder::Page;

use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The form that adds a provider.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/oidc/New")]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderNewViewData
{
    pub breadcrumbs: Vec<Breadcrumb>,
    pub create_check: ActionCheck,
}

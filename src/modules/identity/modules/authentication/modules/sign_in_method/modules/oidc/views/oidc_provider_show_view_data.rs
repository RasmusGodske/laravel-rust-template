use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// One provider: its fields (greyed when the deployment sets it), and to remove it when it is an added one.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/oidc/Show")]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderShowViewData
{
    pub breadcrumbs: Vec<Breadcrumb>,
    pub provider: OidcProviderRow,
    pub update_check: ActionCheck,
    pub delete_check: ActionCheck,
}

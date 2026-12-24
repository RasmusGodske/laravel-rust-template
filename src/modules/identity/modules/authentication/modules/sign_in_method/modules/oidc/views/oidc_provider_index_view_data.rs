use laravel_rust_wayfinder::Page;

use crate::modules::app_setting::AppSettingRow;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The providers: the deployment's (greyed) and the ones added, with the way to add one and the one setting about OpenID Connect as a whole.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/oidc/Index")]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderIndexViewData
{
    pub breadcrumbs: Vec<Breadcrumb>,
    pub providers: Vec<OidcProviderRow>,
    /// Whether the sign-in page goes straight to the provider (with exactly one, and OpenID Connect the only way in).
    pub go_straight: AppSettingRow,
    pub create_check: ActionCheck,
    pub update_check: ActionCheck,
    pub create_path: String,
}

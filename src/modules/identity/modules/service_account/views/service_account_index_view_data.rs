use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::service_account::data::ServiceAccountRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/service_account/ServiceAccounts")]
pub struct ServiceAccountIndexViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub accounts: Vec<ServiceAccountRow>,
    /// May this actor create service accounts at all? The page hides the control on a refusal.
    pub create_check: ActionCheck,
    /// The secret of the token just made. Shown once, and never again.
    pub new_secret: Option<String>,
}

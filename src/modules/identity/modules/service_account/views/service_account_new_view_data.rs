use laravel_rust_wayfinder::Page;

use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/service_account/ServiceAccountNew")]
pub struct ServiceAccountNewViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    /// May this actor create service accounts at all? The page says why not on a refusal.
    pub create_check: ActionCheck,
}

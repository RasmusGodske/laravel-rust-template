use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::service_account::data::ServiceAccountRow;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/service_account/ServiceAccounts")]
pub struct ServiceAccountIndexViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub accounts: Vec<ServiceAccountRow>,
    /// The secret of the token just made. Shown once, and never again.
    pub new_secret: Option<String>,
}

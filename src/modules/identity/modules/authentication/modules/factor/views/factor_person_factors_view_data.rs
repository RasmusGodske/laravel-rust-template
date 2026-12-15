use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::factor::data::{FactorActivityRow, FactorRow};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// What an admin sees of one person's factors: read-only, plus "retire".
#[derive(Page)]
#[page("identity/authentication/factor/PersonFactors")]
pub struct FactorPersonFactorsViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub user_id: String,
    pub factors: Vec<FactorRow>,
    pub activity: Vec<FactorActivityRow>,
    /// Whether this admin may reset now: refuses with "Verify it's you first." when they have not verified recently.
    pub reset_check: ActionCheck,
}

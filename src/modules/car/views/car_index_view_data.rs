use laravel_rust_wayfinder::Page;

use crate::modules::car::data::CarRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("car/Index")]
pub struct CarIndexViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub cars: Vec<CarRow>,
    /// May this actor create cars at all? The page hides the control on a refusal.
    pub create_check: ActionCheck,
}

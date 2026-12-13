use laravel_rust_wayfinder::Page;

use crate::modules::car::data::CarRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("car/Show")]
pub struct CarShowViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub car: CarRow,
    /// May this actor change this car? The page shows the control disabled, with the refusal's message as its tooltip.
    pub update_check: ActionCheck,
}

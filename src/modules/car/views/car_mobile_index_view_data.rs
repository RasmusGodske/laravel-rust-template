use laravel_rust_wayfinder::Page;

use crate::modules::car::data::CarRow;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("car/MobileIndex")]
pub struct CarMobileIndexViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub cars: Vec<CarRow>,
}

use laravel_rust_wayfinder::Page;

use crate::modules::car::data::CarFormValues;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The create and edit form. `car_id` is empty when creating.
#[derive(Page)]
#[page("car/Form")]
pub struct CarFormViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub car_id: Option<String>,
    pub values: CarFormValues,
}

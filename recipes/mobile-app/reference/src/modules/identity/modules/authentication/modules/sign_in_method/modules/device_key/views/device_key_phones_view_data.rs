use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::DeviceKeyRow;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page that lists a person's phones.
#[derive(Page)]
#[page("identity/authentication/sign_in_method/device_key/Phones")]
pub struct DeviceKeyPhonesViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub phones: Vec<DeviceKeyRow>,
}

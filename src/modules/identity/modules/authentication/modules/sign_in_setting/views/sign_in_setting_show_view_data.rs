use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingMethod, SignInSettingRow,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page of the sign-in settings: each setting, where its value comes from, and the form to change what the deployment leaves open.
#[derive(Page)]
#[page("identity/authentication/sign_in_setting/Show")]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingShowViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub settings: Vec<SignInSettingRow>,
    /// Every method there is (each registers itself), with its own page when it has one.
    pub methods: Vec<SignInSettingMethod>,
    /// May this actor change them? The page says why not on a refusal.
    pub update_check: ActionCheck,
}

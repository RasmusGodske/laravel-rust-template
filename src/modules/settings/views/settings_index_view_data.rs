use laravel_rust_wayfinder::Page;

use crate::modules::settings::data::SettingsCard;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("settings/Index")]
pub(in crate::modules::settings) struct SettingsIndexViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    /// The cards the modules handed over for this actor, in order.
    pub cards: Vec<SettingsCard>,
}

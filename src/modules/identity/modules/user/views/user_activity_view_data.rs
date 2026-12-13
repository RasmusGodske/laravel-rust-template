use laravel_rust_wayfinder::Page;

use crate::modules::activity::ActivityRow;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// Everything one actor did, as principal or performer.
#[derive(Page)]
#[page("identity/user/Activity")]
pub struct UserActivityViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub actor_id: String,
    pub rows: Vec<ActivityRow>,
}

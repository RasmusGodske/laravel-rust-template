use laravel_rust_wayfinder::Page;

use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/user/UserInvite")]
pub struct UserInviteViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    /// May this actor invite a user now (any user, not one record)? The page says why not on a refusal.
    pub invite_check: ActionCheck,
}

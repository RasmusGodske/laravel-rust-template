use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::user::data::UserRow;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/user/Users")]
pub struct UserIndexViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub users: Vec<UserRow>,
    /// May this actor invite a user now (any user, not one record)?
    pub invite_check: ActionCheck,
}

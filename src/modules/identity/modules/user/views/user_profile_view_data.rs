use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("identity/user/Profile")]
pub struct UserProfileViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub name: String,
    pub email: String,
}

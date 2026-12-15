use laravel_rust_wayfinder::Page;

use crate::modules::identity::modules::authentication::modules::factor::{FactorKind, FactorRow};
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The second-factor step: the factors the person can prove with, or the kinds they may set up when they have none.
#[derive(Page)]
#[page("identity/authentication/sign_in_step/SecondFactor")]
pub struct SecondFactorViewData {
    pub breadcrumbs: Vec<Breadcrumb>,
    pub factors: Vec<FactorRow>,
    pub setup_kinds: Vec<FactorKind>,
    /// The secret of a second-factor link the person opened: the page asks them to confirm it.
    pub link_token: Option<String>,
}

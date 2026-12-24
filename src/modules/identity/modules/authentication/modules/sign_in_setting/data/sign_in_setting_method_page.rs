use serde::Serialize;
use ts_rs::TS;

/// The own page of a method.
#[derive(Clone, Debug, Serialize, TS)]
pub struct SignInSettingMethodPage {
    pub label: String,
    pub href: String,
}

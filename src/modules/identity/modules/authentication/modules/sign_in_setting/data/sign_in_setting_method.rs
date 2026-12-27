use serde::Serialize;
use ts_rs::TS;

use super::SignInSettingMethodPage;

/// A sign-in method as the overview shows it: its key, its label, and where its own page is when it has real settings of its own.
#[derive(Clone, Debug, Serialize, TS)]
pub struct SignInSettingMethod {
    /// `password`, `magic_link`: what the setting `sign_in.methods` lists, for a method that is ticked.
    pub key: String,
    pub label: String,
    /// The method's own page and what to call the link to it; none for a method with no settings beyond being on.
    pub page: Option<SignInSettingMethodPage>,
    /// Whether the person switches the method on or off here. False for a method that is on by its own rule (the overview then only says whether it is on).
    /// The overview sets it from the registration; a method leaves it `true`.
    pub ticked: bool,
    /// For a method that is not ticked: whether it is on now. The overview sets it; a method leaves it `false`.
    pub on: bool,
    /// For a method that is not ticked: what to say beside its link while it is on, and while it is off (the method's own words).
    pub description_when_on: Option<String>,
    pub description_when_off: Option<String>,
    /// Why the method does not work now, in words, when it does not: it stays on, and the sign-in page does not show it.
    pub why_not_working: Option<String>,
}

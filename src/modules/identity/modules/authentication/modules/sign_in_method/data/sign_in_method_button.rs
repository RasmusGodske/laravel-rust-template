/// A button of the sign-in page that a method adds: its label and where it leads.
#[derive(Clone, Debug, serde::Serialize, ts_rs::TS)]
pub struct SignInMethodButton {
    pub label: String,
    pub href: String,
}

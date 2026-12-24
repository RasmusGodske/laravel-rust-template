use serde::Serialize;
use ts_rs::TS;

/// One setting of the overview as the page shows it.
#[derive(Clone, Debug, Serialize, TS)]
pub struct SignInSettingRow {
    /// `methods` or `sign_up`.
    pub key: String,
    /// `deployment`, `saved` or `default`.
    pub source: String,
    pub value: String,
    /// The environment variable that sets it for the deployment, so the page can say which one does.
    pub environment_name: String,
}

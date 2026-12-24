use serde::Serialize;
use ts_rs::TS;

/// One setting as a page shows it. A secret's value is never in it, only whether it is set.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AppSettingRow {
    pub name: String,
    /// `deployment`, `saved` or `default`.
    pub source: String,
    /// The value in force: empty for a secret.
    pub value: String,
    pub is_secret: bool,
    /// Whether a value is in force (what a secret shows instead of its value).
    pub is_set: bool,
    /// The environment variable that sets it for the deployment, so a page can say which one does.
    pub environment_name: String,
}

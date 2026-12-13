use serde::Serialize;
use ts_rs::TS;

/// What the layout of a public page needs.
#[derive(Clone, Debug, Serialize, TS)]
pub struct WebShellPublicLayout {
    pub app_name: String,
}

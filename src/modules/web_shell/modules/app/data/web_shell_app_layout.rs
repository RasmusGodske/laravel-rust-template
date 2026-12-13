use serde::Serialize;
use ts_rs::TS;

use crate::modules::web_shell::{WebShellNavEntry, WebShellSignedInUser};

/// What the layout of a app page needs.
#[derive(Clone, Debug, Serialize, TS)]
pub struct WebShellAppLayout {
    pub app_name: String,
    pub navigation: Vec<WebShellNavEntry>,
    pub signed_in_as: WebShellSignedInUser,
}

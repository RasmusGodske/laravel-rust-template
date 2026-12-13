use serde::Serialize;
use ts_rs::TS;

use crate::modules::web_shell::{WebShellNavEntry, WebShellSignedInUser};

/// What the layout of a phone page needs. Nobody is signed in on `/mobile/auth`.
#[derive(Clone, Debug, Serialize, TS)]
pub struct WebShellMobileLayout {
    pub app_name: String,
    pub tabs: Vec<WebShellNavEntry>,
    pub signed_in_as: Option<WebShellSignedInUser>,
}

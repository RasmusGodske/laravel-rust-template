use serde::Serialize;
use ts_rs::TS;

use crate::modules::web_shell::modules::admin::WebShellAdminLayout;
use crate::modules::web_shell::modules::app::WebShellAppLayout;
use crate::modules::web_shell::modules::mobile::WebShellMobileLayout;
use crate::modules::web_shell::modules::public::WebShellPublicLayout;

/// What the layout of this request's shell needs: one variant per shell, filled in by that shell's own middleware.
#[derive(Clone, Debug, Serialize, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum WebShellLayout {
    Public(WebShellPublicLayout),
    App(WebShellAppLayout),
    Admin(WebShellAdminLayout),
    Mobile(WebShellMobileLayout),
}

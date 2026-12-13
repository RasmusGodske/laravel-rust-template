use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::data::WebShellErrorDetail;

/// The error page, which the framework renders for every error.
#[derive(Page)]
#[page("web_shell/Error")]
pub struct WebShellErrorViewData {
    pub error: WebShellErrorDetail,
}

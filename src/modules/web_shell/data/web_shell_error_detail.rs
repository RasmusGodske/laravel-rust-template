use serde::Serialize;
use ts_rs::TS;

/// What the framework tells the error page.
#[derive(Clone, Debug, Serialize, TS)]
pub struct WebShellErrorDetail {
    pub status: u16,
    pub message: String,
}

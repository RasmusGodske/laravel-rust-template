use serde::Serialize;
use ts_rs::TS;

/// One entry of a shell's navigation. The `href` is built from the handler's route, never written out.
#[derive(Clone, Debug, Serialize, TS)]
pub struct WebShellNavEntry {
    pub label: String,
    pub href: String,
    pub icon: String,
}

impl WebShellNavEntry {
    pub fn new(label: &str, href: String, icon: &str) -> Self {
        Self {
            label: label.to_owned(),
            href,
            icon: icon.to_owned(),
        }
    }
}
